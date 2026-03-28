export interface Vector2 {
  x: number;
  y: number;
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export type EdgeAssignment = 'M' | 'V' | 'U' | 'F' | 'B';
// M = Mountain, V = Valley, U = Unassigned, F = Flat (facet), B = Boundary

export interface FoldFile {
  file_spec: number;
  file_creator?: string;
  file_author?: string;
  file_title?: string;
  file_description?: number;
  
  // Geometry
  vertices_coords?: number[][];
  edges_vertices?: number[][];
  edges_assignment?: string[];
  edges_foldAngle?: number[];
  
  // Faces
  faces_vertices?: number[][];
  faces_edges?: number[][];
  
  // 2D/3D positions
  vertices2D?: Vector2[];
  vertices3D?: Vector3[];
  
  // Frames for animation
  frames?: FoldFile[];
  file_frames?: FoldFile[];
  
  // Stacking order
  faceOrder?: number[][];
}

export interface CreasePattern {
  vertices: Vector2[];
  edges: { start: number; end: number; assignment: EdgeAssignment }[];
  faces: number[][];
  foldedState?: Vector3[][];
}

export interface FoldStep {
  id: number;
  description: string;
  creases: number[];
  type: 'mountain' | 'valley' | 'pre-fold' | 'sink';
  mesh: FoldFile;
}

export interface ValidationResult {
  isValid: boolean;
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats: {
    creases: number;
    vertices: number;
    faces: number;
  };
}

export interface ProcessingResult {
  success: boolean;
  steps: FoldStep[];
  frames: FoldFile[];
  processingTime: number;
  error?: string;
}
