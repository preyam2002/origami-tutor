export interface DetectedLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ImageProcessingOptions {
  threshold: number;
  minLineLength: number;
  maxLineGap: number;
}

const DEFAULT_OPTIONS: ImageProcessingOptions = {
  threshold: 50,
  minLineLength: 20,
  maxLineGap: 10,
};

export async function processImage(
  file: File,
  options: Partial<ImageProcessingOptions> = {}
): Promise<DetectedLine[]> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    
    reader.onload = (e) => {
      img.onload = () => {
        try {
          const lines = detectLines(img, opts);
          resolve(lines);
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function detectLines(img: HTMLImageElement, options: ImageProcessingOptions): DetectedLine[] {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to get canvas context');
  
  // Scale down for performance
  const scale = Math.min(1, 800 / Math.max(img.width, img.height));
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data, width, height } = imageData;
  
  // Convert to grayscale and detect edges
  const gray = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    // luminance = 0.299*R + 0.587*G + 0.114*B
    gray[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }
  
  // Simple edge detection (Sobel-like)
  const edges = new Float32Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      
      // Gradient in x and y
      const gx = 
        -gray[(y-1)*width + (x-1)] + gray[(y-1)*width + (x+1)] +
        -2*gray[y*width + (x-1)] + 2*gray[y*width + (x+1)] +
        -gray[(y+1)*width + (x-1)] + gray[(y+1)*width + (x+1)];
        
      const gy = 
        -gray[(y-1)*width + (x-1)] - 2*gray[(y-1)*width + x] - gray[(y-1)*width + (x+1)] +
        gray[(y+1)*width + (x-1)] + 2*gray[(y+1)*width + x] + gray[(y+1)*width + (x+1)];
      
      edges[idx] = Math.sqrt(gx * gx + gy * gy);
    }
  }
  
  // Threshold and extract points on edges
  const edgePoints: [number, number][] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (edges[y * width + x] > options.threshold) {
        edgePoints.push([x, y]);
      }
    }
  }
  
  // Group points into lines using simple clustering
  const lines = groupPointsIntoLines(edgePoints, width, height);
  
  // Normalize to 0-1 range
  return lines.map(([p1, p2]) => ({
    x1: p1[0] / width,
    y1: 1 - p1[1] / height, // Flip Y
    x2: p2[0] / width,
    y2: 1 - p2[1] / height,
  }));
}

function groupPointsIntoLines(
  points: [number, number][],
  width: number,
  height: number
): [[number, number], [number, number]][] {
  if (points.length === 0) return [];
  
  // Simple Hough-like transform for lines
  // Divide image into cells and find dominant line directions
  const cellSize = 50;
  const lines: [[number, number], [number, number]][] = [];
  
  // For each cell, try to find lines
  for (let cy = 0; cy < height; cy += cellSize) {
    for (let cx = 0; cx < width; cx += cellSize) {
      const cellPoints = points.filter(([x, y]) => 
        x >= cx && x < cx + cellSize && y >= cy && y < cy + cellSize
      );
      
      if (cellPoints.length > 10) {
        // Find approximate line through points using PCA-like approach
        const line = fitLineToPoints(cellPoints);
        if (line) {
          // Extend line to cell boundaries
          const extended = extendLineToBounds(line, cx, cy, cx + cellSize, cy + cellSize);
          if (extended) {
            lines.push(extended);
          }
        }
      }
    }
  }
  
  // Merge nearby lines
  return mergeSimilarLines(lines);
}

function fitLineToPoints(points: [number, number][]): [[number, number], [number, number]] | null {
  if (points.length < 2) return null;
  
  // Simple linear regression
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  const n = points.length;
  
  for (const [x, y] of points) {
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
  }
  
  const denom = n * sumXX - sumX * sumX;
  if (Math.abs(denom) < 0.001) {
    // Vertical line
    const x = sumX / n;
    return [[x, 0], [x, 1]];
  }
  
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  
  return [[0, intercept], [1, slope + intercept]];
}

function extendLineToBounds(
  line: [[number, number], [number, number]],
  xMin: number,
  yMin: number,
  xMax: number,
  yMax: number
): [[number, number], [number, number]] | null {
  const [[x1, y1], [x2, y2]] = line;
  
  const dx = x2 - x1;
  const dy = y2 - y1;
  
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return null;
  
  const results: [number, number][] = [];
  
  // Find intersections with each boundary
  if (Math.abs(dx) > 0.001) {
    // Left boundary
    const t = (xMin - x1) / dx;
    if (t >= 0) results.push([xMin, y1 + t * dy]);
    // Right boundary
    const t2 = (xMax - x1) / dx;
    if (t2 >= 0) results.push([xMax, y1 + t2 * dy]);
  }
  
  if (Math.abs(dy) > 0.001) {
    // Bottom boundary
    const t = (yMin - y1) / dy;
    if (t >= 0) results.push([x1 + t * dx, yMin]);
    // Top boundary
    const t2 = (yMax - y1) / dy;
    if (t2 >= 0) results.push([x1 + t2 * dx, yMax]);
  }
  
  if (results.length < 2) return null;
  
  // Return the two points farthest apart
  results.sort((a, b) => a[0] - b[0]);
  return [results[0], results[results.length - 1]];
}

function mergeSimilarLines(
  lines: [[number, number], [number, number]][]
): [[number, number], [number, number]][] {
  if (lines.length <= 1) return lines;
  
  // Simple merge: keep lines that are far enough apart
  const merged: [[number, number], [number, number]][] = [];
  const threshold = 0.05;
  
  for (const line of lines) {
    let similar = false;
    for (const existing of merged) {
      if (linesAreSimilar(line, existing, threshold)) {
        similar = true;
        break;
      }
    }
    if (!similar) {
      merged.push(line);
    }
  }
  
  return merged;
}

function linesAreSimilar(
  l1: [[number, number], [number, number]],
  l2: [[number, number], [number, number]],
  threshold: number
): boolean {
  const [p1, p2] = l1;
  const [p3, p4] = l2;
  
  // Check if midpoints are close
  const mid1 = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const mid2 = [(p3[0] + p4[0]) / 2, (p3[1] + p4[1]) / 2];
  
  const dist = Math.sqrt(
    Math.pow(mid1[0] - mid2[0], 2) + Math.pow(mid1[1] - mid2[1], 2)
  );
  
  return dist < threshold;
}

export function linesToFoldFormat(
  lines: DetectedLine[],
  width: number = 1,
  height: number = 1
): object {
  // Convert lines to vertices and edges
  const vertices: [number, number][] = [];
  const edges: [number, number][] = [];
  
  // Add all line endpoints as vertices
  for (const line of lines) {
    const x1 = line.x1 * width;
    const y1 = line.y1 * height;
    const x2 = line.x2 * width;
    const y2 = line.y2 * height;
    
    // Find or add vertices
    const v1Idx = findOrAddVertex(vertices, x1, y1);
    const v2Idx = findOrAddVertex(vertices, x2, y2);
    
    if (v1Idx !== v2Idx) {
      edges.push([v1Idx, v2Idx]);
    }
  }
  
  // Better M/V assignment heuristic based on edge direction and position
  const assignments = edges.map((edge) => {
    const v1 = vertices[edge[0]];
    const v2 = vertices[edge[1]];
    if (!v1 || !v2) return 'U';
    
    const dx = v2[0] - v1[0];
    const dy = v2[1] - v1[1];
    const angle = Math.atan2(dy, dx);
    
    // Use angle to create varied assignment
    // Horizontal-ish edges get M, vertical-ish get V
    const normalizedAngle = Math.abs(angle);
    if (normalizedAngle < Math.PI / 4 || normalizedAngle > 3 * Math.PI / 4) {
      return 'M'; // More horizontal -> mountain
    }
    return 'V'; // More vertical -> valley
  });
  
  return {
    file_spec: 1.1,
    file_creator: 'OrigamiTutor Image Processor',
    file_classes: ['singleModel'],
    frame_classes: ['creasePattern'],
    vertices_coords: vertices,
    edges_vertices: edges,
    edges_assignment: assignments,
    faces_vertices: [],
  };
}

function findOrAddVertex(vertices: [number, number][], x: number, y: number): number {
  const tolerance = 0.01;
  for (let i = 0; i < vertices.length; i++) {
    const [vx, vy] = vertices[i];
    if (Math.abs(vx - x) < tolerance && Math.abs(vy - y) < tolerance) {
      return i;
    }
  }
  vertices.push([x, y]);
  return vertices.length - 1;
}
