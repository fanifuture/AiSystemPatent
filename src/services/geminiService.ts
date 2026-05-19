/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface EvaluationResult {
  isNovel: boolean;
  legalJustification: string;
  referenceNumber: string;
  reportText: string;
  confidenceScore: number;
  priorArtMatches: Array<{ title: string; overlap: string; source: string }>;
  provisionalCertId: string;
  wipoUrl?: string;
}

export async function evaluateInvention(
  title: string,
  description: string,
  claims: string,
  ipcCategory: string,
  applicantEmail: string,
  referenceNumber: string,
  drawings: File[] = [],
  profilePhoto: File | null = null,
  idPhoto: File | null = null,
  publicationNumber?: string,
  isStartup: boolean = false
): Promise<EvaluationResult> {
  console.log("L³ AI ENGINE: Starting legal compliance scan...");
  
  const fileToBase64 = async (file: File): Promise<any> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64Data = result.split(',')[1];
        resolve({
          inlineData: {
            data: base64Data,
            mimeType: file.type
          }
        });
      };
      reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
      reader.readAsDataURL(file);
    });
  };

  const drawingParts = await Promise.all(drawings.map(f => fileToBase64(f)));
  const bioFiles = [profilePhoto, idPhoto].filter(Boolean) as File[];
  const bioParts = await Promise.all(bioFiles.map(f => fileToBase64(f)));

  const response = await fetch("/api/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title,
      description,
      claims,
      ipcCategory,
      referenceNumber,
      images: [...drawingParts, ...bioParts],
      isStartup,
      publicationNumber
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to call the Gemini API.");
  }

  const result = await response.json();
  return {
    ...result,
    referenceNumber
  };
}

export interface SampleInvention {
  title: string;
  description: string;
  claims: string;
  ipcCategory: string;
  inventorName: string;
  inventorId: string;
  publicationNumber: string;
  wipoUrl: string;
}

export async function generateSampleInvention(): Promise<SampleInvention> {
  const response = await fetch("/api/sample", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || "Failed to generate sample data.");
  }

  return await response.json();
}
