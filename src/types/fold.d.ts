declare module 'fold' {
  export function edges_vertices_to_faces_vertices(fold: unknown): void;
  export function edges_vertices_to_edges_faces_edges(fold: unknown): void;
  export function flatFoldedGeometry(fold: unknown, rootFace?: number): number;
  
  export const convert: {
    edges_vertices_to_faces_vertices: (fold: unknown) => void;
    edges_vertices_to_edges_faces_edges: (fold: unknown) => void;
    flatFoldedGeometry: (fold: unknown, rootFace?: number) => number;
  };
  
  export const filter: {
    edgesAssigned: (fold: unknown, target: string) => number[];
    mountainEdges: (fold: unknown) => number[];
    valleyEdges: (fold: unknown) => number[];
    boundaryEdges: (fold: unknown) => number[];
    subdivideCrossingEdges_vertices: (fold: unknown, epsilon: number) => unknown;
  };
}
