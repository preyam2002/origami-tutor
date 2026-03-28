import type { FoldFile, ValidationResult, EdgeAssignment } from '../types';

export function parseFoldFile(content: string): FoldFile {
  try {
    const data = JSON.parse(content);
    return validateAndNormalizeFold(data);
  } catch (e) {
    throw new Error(`Failed to parse FOLD file: ${e}`);
  }
}

function validateAndNormalizeFold(data: Partial<FoldFile>): FoldFile {
  // Validate required fields
  if (!data.vertices_coords || !Array.isArray(data.vertices_coords)) {
    throw new Error('Invalid FOLD file: missing vertices_coords');
  }
  if (!data.edges_vertices || !Array.isArray(data.edges_vertices)) {
    throw new Error('Invalid FOLD file: missing edges_vertices');
  }
  
  return {
    file_spec: data.file_spec || 1,
    file_creator: data.file_creator,
    file_author: data.file_author,
    file_title: data.file_title,
    file_description: data.file_description,
    vertices_coords: data.vertices_coords,
    edges_vertices: data.edges_vertices,
    edges_assignment: data.edges_assignment || [],
    edges_foldAngle: data.edges_foldAngle,
    faces_vertices: data.faces_vertices || [],
    faces_edges: data.faces_edges,
    vertices2D: data.vertices2D,
    vertices3D: data.vertices3D,
    frames: data.file_frames || data.frames || [],
    faceOrder: data.faceOrder,
  };
}

export function validateCreasePattern(file: FoldFile): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Basic stats
  const creases = file.edges_vertices?.length || 0;
  const vertices = file.vertices_coords?.length || 0;
  const faces = file.faces_vertices?.length || 0;
  
  // Check for empty file
  if (creases === 0) {
    errors.push('No creases found in pattern');
  }
  if (vertices === 0) {
    errors.push('No vertices found in pattern');
  }
  
  // Validate edge assignments
  const assignments = file.edges_assignment || [];
  const assignmentCounts = { M: 0, V: 0, U: 0, F: 0, B: 0 };
  
  assignments.forEach((a) => {
    if (a && ['M', 'V', 'U', 'F', 'B'].includes(a)) {
      assignmentCounts[a as EdgeAssignment]++;
    }
  });
  
  // Check Maekawa's theorem (simplified check)
  const mvDiff = Math.abs(assignmentCounts.M - assignmentCounts.V);
  if (mvDiff > 2 && assignments.length > 0) {
    warnings.push(`Mountain-valley assignment difference is ${mvDiff}, pattern may not be flat-foldable`);
  }
  
  // Check for unassigned edges
  if (assignmentCounts.U === creases && creases > 0) {
    warnings.push('All creases are unassigned - will use default folding');
  }
  
  return {
    isValid: errors.length === 0,
    valid: errors.length === 0,
    errors,
    warnings,
    stats: { creases, vertices, faces },
  };
}

export function foldToJson(file: FoldFile): string {
  return JSON.stringify(file, null, 2);
}

export function createDefaultFold(): FoldFile {
  return {
    file_spec: 1,
    file_creator: 'OrigamiTutor',
    vertices_coords: [],
    edges_vertices: [],
    edges_assignment: [],
    faces_vertices: [],
  };
}
