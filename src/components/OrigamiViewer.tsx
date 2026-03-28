import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { FoldFile, FoldStep } from '../types';

interface OrigamiViewerProps {
  foldFile: FoldFile | null;
  currentStep?: FoldStep | null;
}

interface FrameData {
  vertices: number[][];
  faces: number[][];
}

function getFrameData(foldFile: FoldFile, frameIndex: number): FrameData {
  const frames = foldFile.frames || [];
  const flatVertices = foldFile.vertices_coords || [];
  
  // Get folded vertices (from frame 1 if available)
  let foldedVertices: number[][] = [];
  if (frames.length > 0 && frames[0]?.vertices_coords) {
    foldedVertices = frames[0].vertices_coords;
  }
  
  // If we have both flat and folded, interpolate based on frameIndex
  if (flatVertices.length > 0 && foldedVertices.length > 0) {
    // If frameIndex is a whole number, return that frame
    if (Number.isInteger(frameIndex) && frameIndex <= frames.length) {
      if (frameIndex === 0) {
        return {
          vertices: flatVertices,
          faces: foldFile.faces_vertices || [],
        };
      }
      const frame = frames[frameIndex - 1];
      return {
        vertices: frame?.vertices_coords || foldedVertices,
        faces: frame?.faces_vertices || foldFile.faces_vertices || [],
      };
    }
    
    // Interpolate between flat and folded
    const t = frameIndex; // 0 = flat, 1 = folded
    const interpolated: number[][] = [];
    const count = Math.min(flatVertices.length, foldedVertices.length);
    
    for (let i = 0; i < count; i++) {
      const flat = flatVertices[i] || [0, 0];
      const folded = foldedVertices[i] || [0, 0, 0];
      interpolated.push([
        (flat[0] || 0) + ((folded[0] || 0) - (flat[0] || 0)) * t,
        (flat[1] || 0) + ((folded[1] || 0) - (flat[1] || 0)) * t,
        (flat[2] || 0) + ((folded[2] || 0) - 0) * t, // flat has no z, use 0
      ]);
    }
    
    return {
      vertices: interpolated,
      faces: foldFile.faces_vertices || [],
    };
  }
  
  // Fallback: use original logic
  if (frames.length === 0) {
    return {
      vertices: flatVertices,
      faces: foldFile.faces_vertices || [],
    };
  }
  
  const frame = frames[frameIndex - 1];
  return {
    vertices: frame?.vertices_coords || flatVertices,
    faces: frame?.faces_vertices || foldFile.faces_vertices || [],
  };
}

function FoldedMesh({ vertices, faces }: { vertices: number[][]; faces: number[][] }) {
  const geometry = useMemo(() => {
    if (!vertices || !faces || vertices.length === 0) {
      return new THREE.BufferGeometry();
    }
    
    const positions: number[] = [];
    
    faces.forEach((face) => {
      if (face.length === 3) {
        face.forEach((vi) => {
          const v = vertices[vi];
          if (v) {
            positions.push(v[0], v[1], v[2] || 0);
          }
        });
      } else if (face.length === 4) {
        const v0 = vertices[face[0]];
        const v1 = vertices[face[1]];
        const v2 = vertices[face[2]];
        const v3 = vertices[face[3]];
        
        if (v0 && v1 && v2 && v3) {
          positions.push(v0[0], v0[1], v0[2] || 0);
          positions.push(v1[0], v1[1], v1[2] || 0);
          positions.push(v2[0], v2[1], v2[2] || 0);
          positions.push(v0[0], v0[1], v0[2] || 0);
          positions.push(v2[0], v2[1], v2[2] || 0);
          positions.push(v3[0], v3[1], v3[2] || 0);
        }
      }
    });
    
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    
    return geo;
  }, [vertices, faces]);
  
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial 
        color="#f5f5f5" 
        side={THREE.DoubleSide}
        roughness={0.8}
        metalness={0.1}
      />
    </mesh>
  );
}

function CreaseLines({ vertices, edges, assignments, activeCreases = [] }: { 
  vertices: number[][]; 
  edges: number[][]; 
  assignments?: string[];
  activeCreases?: number[];
}) {
  if (!vertices || !edges) return null;
  
  const isActive = (idx: number) => activeCreases.includes(idx);
  
  const getColor = (assignment?: string, idx?: number): string => {
    const active = idx !== undefined && isActive(idx);
    if (active) return '#f59e0b';
    
    switch (assignment) {
      case 'M': return '#e74c3c';
      case 'V': return '#3498db';
      case 'F': return '#95a5a6';
      case 'B': return '#2c3e50';
      default: return '#7f8c8d';
    }
  };
  
  const lines = edges.map((edge, idx) => {
    const v1 = vertices[edge[0]];
    const v2 = vertices[edge[1]];
    if (!v1 || !v2) return null;
    
    const z = 0.005 + (isActive(idx) ? 0.02 : 0);
    
    return {
      points: [
        [v1[0], v1[1], z] as [number, number, number],
        [v2[0], v2[1], z] as [number, number, number],
      ] as [number, number, number][],
      color: getColor(assignments?.[idx], idx),
      width: isActive(idx) ? 4 : (assignments?.[idx] === 'B' ? 2 : 1),
    };
  }).filter((l): l is { points: [number, number, number][]; color: string; width: number } => l !== null);
  
  return (
    <>
      {lines.map((line, idx) => (
        <Line
          key={idx}
          points={line.points}
          color={line.color}
          lineWidth={line.width}
        />
      ))}
    </>
  );
}

function Scene({ foldFile, frameIndex, activeCreases }: { 
  foldFile: FoldFile; 
  frameIndex: number;
  activeCreases?: number[];
}) {
  const { vertices, faces } = useMemo(() => 
    getFrameData(foldFile, frameIndex), 
    [foldFile, frameIndex]
  );
  
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[10, 10, 10]} intensity={0.8} />
      <directionalLight position={[-10, -10, -5]} intensity={0.3} />
      
      <FoldedMesh vertices={vertices} faces={faces} />
      <CreaseLines 
        vertices={vertices} 
        edges={foldFile.edges_vertices || []} 
        assignments={foldFile.edges_assignment}
        activeCreases={activeCreases}
      />
    </>
  );
}

export function OrigamiViewer({ foldFile, currentStep }: OrigamiViewerProps) {
  const activeCreases = currentStep?.creases ?? [];
  const stepType = currentStep?.type ?? '';
  
  const frames = foldFile?.frames || [];
  const [frameIndex, setFrameIndex] = useState(0);
  
  if (!foldFile) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-lg">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400 mb-2">
            Upload a crease pattern to view
          </p>
          <p className="text-xs text-gray-400">
            Red = Mountain, Blue = Valley
          </p>
        </div>
      </div>
    );
  }
  
  const is3D = frames.length > 0;
  
  return (
    <div className="w-full h-full rounded-lg overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 relative">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, is3D ? 2 : 5]} />
        <OrbitControls enablePan enableZoom enableRotate />
        <Scene foldFile={foldFile} frameIndex={frameIndex} activeCreases={activeCreases} />
      </Canvas>
      
      {currentStep && (
        <div className="absolute top-4 left-4 bg-amber-500/90 text-white px-3 py-2 rounded-lg text-sm font-medium shadow-lg">
          {stepType === 'mountain' && '⛰️ Mountain Fold'}
          {stepType === 'valley' && '🌊 Valley Fold'}
          {stepType === 'pre-fold' && '📌 Pre-fold'}
          {stepType === 'sink' && '⬇️ Sink'}
        </div>
      )}
      
      {is3D && (
        <div className="absolute top-4 right-4 bg-green-500/90 text-white px-3 py-2 rounded-lg text-xs font-medium shadow-lg">
          🦢 3D Folding Available
        </div>
      )}
      
      {is3D && (
        <div className="absolute bottom-20 left-4 right-4 bg-white/90 dark:bg-gray-800/90 rounded-lg p-3 text-xs shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-gray-700 dark:text-gray-300">
              Fold Animation
            </span>
            <span className="text-gray-500">
              {Math.round(frameIndex * 100)}% Folded
            </span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={frameIndex * 100}
            onChange={(e) => setFrameIndex(parseFloat(e.target.value) / 100)}
            className="w-full h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>Flat</span>
            <span>Folded</span>
          </div>
        </div>
      )}
      
      <div className="absolute bottom-4 left-4 bg-white/90 dark:bg-gray-800/90 rounded-lg p-3 text-xs shadow-lg">
        <div className="font-medium mb-2 text-gray-700 dark:text-gray-300">Legend</div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className="text-gray-600 dark:text-gray-400">Mountain</span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <div className="w-3 h-3 rounded-full bg-blue-500"></div>
          <span className="text-gray-600 dark:text-gray-400">Valley</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-gray-700"></div>
          <span className="text-gray-600 dark:text-gray-400">Boundary</span>
        </div>
      </div>
    </div>
  );
}
