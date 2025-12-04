import { GoogleGenAI, Type } from "@google/genai";
import { Student, LayoutConfig, SeatAssignment } from "../types";

const getClient = () => {
  // Safety check: Ensure process exists before accessing it
  const apiKey = (typeof process !== 'undefined' && process.env) ? process.env.API_KEY : '';
  if (!apiKey) {
    throw new Error("API Key is missing or process.env is unavailable");
  }
  return new GoogleGenAI({ apiKey });
};

export const generateSmartSeating = async (
  students: Student[],
  layout: LayoutConfig,
  assignments: SeatAssignment[], // Current state (includes locks)
  promptText: string
): Promise<SeatAssignment[]> => {
  try {
    const ai = getClient();
    const totalSeats = layout.rows * layout.columns;

    // Filter out locked students/seats so AI doesn't move them
    // Also filter out VOID seats (❌)
    const lockedAssignments = assignments.filter(a => (a.isLocked && a.studentId) || a.isVoid);
    const lockedStudentIds = new Set(assignments.filter(a => a.isLocked && a.studentId).map(a => a.studentId));
    const availableStudents = students.filter(s => !lockedStudentIds.has(s.id));
    
    // Create a map of available seat indices
    // Exclude locked AND void seats
    const unavailableSeatIndices = new Set(assignments.filter(a => a.isLocked || a.isVoid).map(a => a.seatIndex));
    
    const availableSeatIndices: number[] = [];
    for (let i = 0; i < totalSeats; i++) {
      if (!unavailableSeatIndices.has(i)) {
        availableSeatIndices.push(i);
      }
    }

    // If no seats or no students to move, return as is
    if (availableSeatIndices.length === 0 || availableStudents.length === 0) {
      return assignments;
    }

    const systemInstruction = `
      You are a Japanese Junior High School teacher's assistant specializing in seating arrangements.
      You will receive a list of students, a grid layout size, and a list of available seat indices.
      You must assign the available students to the available seats based on the user's specific request (e.g., "mix genders", "boys in front").
      
      Layout Info:
      - Rows: ${layout.rows}
      - Columns: ${layout.columns}
      - Blackboard Position: ${layout.blackboardPos}
      - Seat Index 0 is typically top-left (or close to blackboard depending on position).
      
      Constraints:
      - Only assign students from the "availableStudents" list.
      - Only place them in "availableSeatIndices".
      - Do not move locked seats (already handled by client).
      - Do not place students in excluded/void seats.
      - Ensure every available student gets a seat if there is space.
    `;

    const userPrompt = `
      Request: ${promptText || "Mix boys and girls evenly."}

      Available Students:
      ${JSON.stringify(availableStudents.map(s => ({ id: s.id, name: s.name, gender: s.gender, notes: s.notes })))}

      Available Seat Indices (0-${totalSeats - 1}):
      ${JSON.stringify(availableSeatIndices)}

      Return a JSON object with a list of assignments.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: userPrompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            newAssignments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  studentId: { type: Type.STRING },
                  seatIndex: { type: Type.INTEGER }
                },
                required: ["studentId", "seatIndex"]
              }
            }
          }
        }
      }
    });

    const result = JSON.parse(response.text || "{}");
    const newAssignmentsMap = new Map<number, string>();
    
    if (result.newAssignments && Array.isArray(result.newAssignments)) {
        result.newAssignments.forEach((item: any) => {
            newAssignmentsMap.set(item.seatIndex, item.studentId);
        });
    }

    // Merge new assignments with existing locked ones
    const finalAssignments: SeatAssignment[] = [];
    
    for (let i = 0; i < totalSeats; i++) {
        const existingAssignment = assignments.find(a => a.seatIndex === i);
        
        // Keep locked or void seats exactly as they were
        if (existingAssignment && (existingAssignment.isLocked || existingAssignment.isVoid)) {
            finalAssignments.push(existingAssignment);
        } else {
            // Assign new student or leave empty
            const newStudentId = newAssignmentsMap.get(i) || null;
            finalAssignments.push({
                seatIndex: i,
                studentId: newStudentId,
                isLeader: false,
                isLocked: false,
                isVoid: false
            });
        }
    }

    return finalAssignments;

  } catch (error) {
    console.error("Gemini Seating Error:", error);
    throw new Error("AI席決め生成に失敗しました。");
  }
};