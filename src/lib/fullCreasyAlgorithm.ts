/* eslint-disable @typescript-eslint/no-explicit-any */
import { filter, convert } from 'fold';

export interface CreaseStep {
  id: number;
  type: 'mountain' | 'valley' | 'pre-fold';
  creases: number[];
  description: string;
  foldAngle: number;
  vertices_coords?: number[][];
  faces_vertices?: number[][];
}

interface FoldData {
  vertices_coords?: number[][];
  edges_vertices?: number[][];
  edges_assignment?: string[];
  faces_vertices?: number[][];
  faces_edges?: number[][];
}

interface Point {
  x: number;
  y: number;
}

function pointDistance(p1: Point, p2: Point): number {
  return Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
}

function findReflectionPairs(
  edges: number[][],
  vertices: number[][],
  assignments: string[]
): { crease1: number; crease2: number }[] {
  const pairs: { crease1: number; crease2: number }[] = [];
  const epsilon = 0.01;
  
  const edgeMids: Point[] = edges.map(([v1, v2]) => ({
    x: (vertices[v1][0] + vertices[v2][0]) / 2,
    y: (vertices[v1][1] + vertices[v2][1]) / 2,
  }));
  
  const edgeVectors: { dx: number; dy: number; len: number }[] = edges.map(([v1, v2]) => {
    const dx = vertices[v2][0] - vertices[v1][0];
    const dy = vertices[v2][1] - vertices[v1][1];
    const len = Math.sqrt(dx * dx + dy * dy);
    return { dx: dx / len, dy: dy / len, len };
  });
  
  for (let i = 0; i < edges.length; i++) {
    if (assignments[i] !== 'M' && assignments[i] !== 'V') continue;
    
    for (let j = i + 1; j < edges.length; j++) {
      if (assignments[j] !== 'M' && assignments[j] !== 'V') continue;
      if (assignments[i] === assignments[j]) continue;
      
      const dist = pointDistance(edgeMids[i], edgeMids[j]);
      
      if (dist < epsilon * 10) {
        const dot = edgeVectors[i].dx * edgeVectors[j].dx + edgeVectors[i].dy * edgeVectors[j].dy;
        if (Math.abs(dot + 1) < 0.1) {
          pairs.push({ crease1: i, crease2: j });
        }
      }
    }
  }
  
  return pairs;
}

interface VertexCreases {
  creases: number[];
}

function buildCreaseGraph(
  edges: number[][],
  assignments: string[]
): Map<number, VertexCreases> {
  const graph = new Map<number, VertexCreases>();
  
  for (let i = 0; i < edges.length; i++) {
    if (assignments[i] !== 'M' && assignments[i] !== 'V') continue;
    
    const [v1, v2] = edges[i];
    if (!graph.has(v1)) graph.set(v1, { creases: [] });
    if (!graph.has(v2)) graph.set(v2, { creases: [] });
    
    graph.get(v1)!.creases.push(i);
    graph.get(v2)!.creases.push(i);
  }
  
  return graph;
}

interface ReflectionPath {
  creases: number[];
  startVertex: number;
  endVertex: number;
}

function findAllReflectionPaths(
  edges: number[][],
  assignments: string[],
  reflectionPairs: { crease1: number; crease2: number }[]
): ReflectionPath[] {
  const paths: ReflectionPath[] = [];
  const creaseToPairs = new Map<number, number[]>();
  
  for (const pair of reflectionPairs) {
    if (!creaseToPairs.has(pair.crease1)) creaseToPairs.set(pair.crease1, []);
    if (!creaseToPairs.has(pair.crease2)) creaseToPairs.set(pair.crease2, []);
    creaseToPairs.get(pair.crease1)!.push(pair.crease2);
    creaseToPairs.get(pair.crease2)!.push(pair.crease1);
  }
  
  const graph = buildCreaseGraph(edges, assignments);
  
  for (const [vertex, info] of graph) {
    if (info.creases.length !== 1) continue;
    
    const startCrease = info.creases[0];
    const visited = new Set<number>();
    const path: number[] = [startCrease];
    visited.add(startCrease);
    
    let currentCrease = startCrease;
    let currentVertex = vertex;
    
    while (true) {
      const [v1, v2] = edges[currentCrease];
      const nextVertex = v1 === currentVertex ? v2 : v1;
      const nextInfo = graph.get(nextVertex);
      
      if (!nextInfo || nextInfo.creases.length !== 2) break;
      
      const nextCreases = nextInfo.creases.filter(c => !visited.has(c));
      if (nextCreases.length === 0) break;
      
      const pairedCreases = creaseToPairs.get(currentCrease) || [];
      let foundNext = false;
      
      for (const nc of nextCreases) {
        if (pairedCreases.includes(nc)) {
          path.push(nc);
          visited.add(nc);
          currentCrease = nc;
          currentVertex = edges[nc][0] === nextVertex ? edges[nc][1] : edges[nc][0];
          foundNext = true;
          break;
        }
      }
      
      if (!foundNext) break;
    }
    
    if (path.length >= 2) {
      paths.push({
        creases: path,
        startVertex: vertex,
        endVertex: currentVertex,
      });
    }
  }
  
  return paths;
}

function getGlobalMaximumPath(paths: ReflectionPath[]): ReflectionPath | null {
  if (paths.length === 0) return null;
  return paths.reduce((max, path) => 
    path.creases.length > max.creases.length ? path : max
  , paths[0]);
}

function computeFoldedGeometry(
  foldData: FoldData,
  creasesToFold: number[],
  foldAngle: number = 180
): { vertices_coords: number[][]; faces_vertices: number[][] } | null {
  try {
    const fold: any = {
      vertices_coords: [...(foldData.vertices_coords || [])],
      edges_vertices: [...(foldData.edges_vertices || [])],
      edges_assignment: [...(foldData.edges_assignment || [])],
      faces_vertices: [...(foldData.faces_vertices || [])],
    };
    
    if (fold.vertices_coords.length === 0) return null;
    
    filter.subdivideCrossingEdges_vertices(fold, 0.001);
    
    if (!fold.faces_vertices || fold.faces_vertices.length === 0) {
      convert.edges_vertices_to_faces_vertices(fold);
    }
    
    convert.edges_vertices_to_edges_faces_edges(fold);
    
    const foldAngles = new Array(fold.edges_vertices.length).fill(0);
    
    for (const creaseIdx of creasesToFold) {
      if (creaseIdx < fold.edges_assignment.length) {
        const assignment = fold.edges_assignment[creaseIdx];
        const angle = assignment === 'M' ? foldAngle : -foldAngle;
        foldAngles[creaseIdx] = angle;
      }
    }
    
    fold.edges_foldAngle = foldAngles;
    
    try {
      convert.flatFoldedGeometry(fold, 0);
    } catch {
      // Ignore fold errors for intermediate states
    }
    
    return {
      vertices_coords: fold.vertices_coords,
      faces_vertices: fold.faces_vertices || [],
    };
  } catch {
    return null;
  }
}

export function generateCreasyStepsWithFrames(
  foldData: FoldData,
  maxSteps: number = 30
): CreaseStep[] {
  const steps: CreaseStep[] = [];
  
  if (!foldData.edges_vertices || foldData.edges_vertices.length === 0) {
    return steps;
  }
  
  const edges = foldData.edges_vertices;
  const assignments = foldData.edges_assignment || [];
  const vertices = foldData.vertices_coords || [];
  
  if (vertices.length === 0) return steps;
  
  console.log('Building reflection graph...');
  
  const reflectionPairs = findReflectionPairs(edges, vertices, assignments);
  console.log('Found reflection pairs:', reflectionPairs.length);
  
  const paths = findAllReflectionPaths(edges, assignments, reflectionPairs);
  console.log('Found reflection paths:', paths.length);
  
  const unassignedIndices = edges.map((_, i) => i).filter(
    i => !assignments[i] || assignments[i] === 'U'
  );
  
  let currentFoldData = { ...foldData };
  
  if (unassignedIndices.length > 0) {
    const batchSize = Math.min(10, unassignedIndices.length);
    for (let i = 0; i < unassignedIndices.length; i += batchSize) {
      const batch = unassignedIndices.slice(i, i + batchSize);
      
      const geometry = computeFoldedGeometry(currentFoldData, batch, 180);
      
      steps.push({
        id: steps.length + 1,
        type: 'pre-fold',
        creases: batch,
        description: `Pre-fold ${batch.length} creases`,
        foldAngle: 180,
        vertices_coords: geometry?.vertices_coords,
        faces_vertices: geometry?.faces_vertices,
      });
    }
  }
  
  const processedPaths = new Set<number>();
  const foldedCreases = new Set<number>();
  
  while (steps.length < maxSteps && processedPaths.size < paths.length) {
    const availablePaths = paths.filter((_, i) => !processedPaths.has(i));
    
    if (availablePaths.length === 0) break;
    
    const maxPath = getGlobalMaximumPath(availablePaths);
    
    if (!maxPath || maxPath.creases.length === 0) break;
    
    const pathIndex = paths.indexOf(maxPath);
    processedPaths.add(pathIndex);
    
    for (const c of maxPath.creases) {
      foldedCreases.add(c);
    }
    
    const type = assignments[maxPath.creases[0]] === 'M' ? 'mountain' : 'valley';
    const foldAngle = type === 'mountain' ? 180 : -180;
    
    const geometry = computeFoldedGeometry(currentFoldData, Array.from(foldedCreases), foldAngle);
    
    steps.push({
      id: steps.length + 1,
      type,
      creases: maxPath.creases,
      description: `Fold ${maxPath.creases.length} creases along ${type === 'mountain' ? 'mountain' : 'valley'} fold path`,
      foldAngle,
      vertices_coords: geometry?.vertices_coords,
      faces_vertices: geometry?.faces_vertices,
    });
    
    if (geometry) {
      currentFoldData = {
        ...currentFoldData,
        vertices_coords: geometry.vertices_coords,
        faces_vertices: geometry.faces_vertices,
      };
    }
  }
  
  const mvIndices = edges.map((_, i) => i).filter(
    i => (assignments[i] === 'M' || assignments[i] === 'V') && !foldedCreases.has(i)
  );
  
  if (mvIndices.length > 0 && steps.length < maxSteps) {
    const batchSize = 5;
    for (let i = 0; i < mvIndices.length && steps.length < maxSteps; i += batchSize) {
      const batch = mvIndices.slice(i, i + batchSize);
      for (const c of batch) foldedCreases.add(c);
      
      const hasM = batch.some(idx => assignments[idx] === 'M');
      const type = hasM ? 'mountain' : 'valley';
      
      const geometry = computeFoldedGeometry(currentFoldData, Array.from(foldedCreases), type === 'mountain' ? 180 : -180);
      
      steps.push({
        id: steps.length + 1,
        type,
        creases: batch,
        description: `Fold ${batch.length} creases along ${type} fold lines`,
        foldAngle: type === 'mountain' ? 180 : -180,
        vertices_coords: geometry?.vertices_coords,
        faces_vertices: geometry?.faces_vertices,
      });
    }
  }
  
  console.log('Generated', steps.length, 'steps with intermediate frames');
  
  return steps;
}

export { computeFoldedGeometry };
