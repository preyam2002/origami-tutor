/* eslint-disable @typescript-eslint/no-explicit-any */
import { convert, filter } from 'fold';

export interface FoldGeometry {
  verticesFlatFoldCoords: number[][];
  facesFlatFoldTransform: number[][][];
  facesFlatFoldOrientation: number[];
}

export function computeFlatFoldedGeometry(foldData: {
  vertices_coords?: number[][];
  edges_vertices?: number[][];
  edges_assignment?: string[];
  faces_vertices?: number[][];
  faces_edges?: number[][];
}): FoldGeometry | null {
  try {
    if (!foldData.vertices_coords || !foldData.edges_vertices) {
      console.error('Missing required fields: vertices_coords, edges_vertices');
      return null;
    }

    const fold: any = {
      vertices_coords: foldData.vertices_coords,
      edges_vertices: foldData.edges_vertices,
      edges_assignment: foldData.edges_assignment || [],
      faces_vertices: foldData.faces_vertices || [],
      faces_edges: foldData.faces_edges || [],
    };

    console.log('Before processing:', {
      vertices: fold.vertices_coords.length,
      edges: fold.edges_vertices.length,
      faces: fold.faces_vertices?.length || 0
    });

    // Step 1: Subdivide crossing edges to create a planar graph
    // This finds intersections and creates vertices at those points
    console.log('Subdividing crossing edges...');
    filter.subdivideCrossingEdges_vertices(fold, 0.001);
    
    console.log('After subdivision:', {
      vertices: fold.vertices_coords.length,
      edges: fold.edges_vertices.length,
      faces: fold.faces_vertices?.length || 0
    });

    // Step 2: If no faces, create them from edges
    if (!fold.faces_vertices || fold.faces_vertices.length === 0) {
      console.log('Computing faces from edges...');
      convert.edges_vertices_to_faces_vertices(fold);
    }
    
    console.log('After face creation:', {
      vertices: fold.vertices_coords.length,
      edges: fold.edges_vertices.length,
      faces: fold.faces_vertices?.length || 0
    });

    // Step 3: Create edge-face relationships
    convert.edges_vertices_to_edges_faces_edges(fold);

    // Step 4: Compute flat-folded geometry
    console.log('Computing flat-folded geometry...');
    const maxError = convert.flatFoldedGeometry(fold, 0);

    if (maxError !== undefined && maxError > 0.1) {
      console.warn(`Flat-fold error: ${maxError}`);
    }

    return {
      verticesFlatFoldCoords: fold.vertices_flatFoldCoords || [],
      facesFlatFoldTransform: fold.faces_flatFoldTransform || [],
      facesFlatFoldOrientation: fold.faces_flatFoldOrientation || [],
    };
  } catch (error) {
    console.error('Error computing flat-folded geometry:', error);
    return null;
  }
}

export function createFoldFrame(
  verticesCoords: number[][],
  facesVertices: number[][]
): { vertices: number[][]; faces: number[][] } {
  return {
    vertices: verticesCoords,
    faces: facesVertices,
  };
}
