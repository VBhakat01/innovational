// This file is machine-generated - edit at your own risk.

'use server';

/**
 * @fileOverview This file defines a Genkit flow for recognizing multimeter readings from an image.
 *
 * It uses the Gemini AI model to analyze the image and extract the digits being displayed.
 *
 * @module src/ai/flows/recognize-multimeter-reading
 *
 * @exports recognizeMultimeterReading - The main function to call the flow.
 * @exports RecognizeMultimeterReadingInput - The input type for the recognizeMultimeterReading function.
 * @exports RecognizeMultimeterReadingOutput - The output type for the recognizeMultimeterReading function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define the input schema for the flow
const RecognizeMultimeterReadingInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a multimeter display, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});

export type RecognizeMultimeterReadingInput = z.infer<
  typeof RecognizeMultimeterReadingInputSchema
>;

// Define the output schema for the flow
const RecognizeMultimeterReadingOutputSchema = z.object({
  reading: z.string().describe('The reading displayed on the multimeter, including any decimal points.'),
});

export type RecognizeMultimeterReadingOutput = z.infer<
  typeof RecognizeMultimeterReadingOutputSchema
>;

// Define the main function to call the flow
export async function recognizeMultimeterReading(
  input: RecognizeMultimeterReadingInput
): Promise<RecognizeMultimeterReadingOutput> {
  return recognizeMultimeterReadingFlow(input);
}

// Define the prompt for the Gemini AI model
const recognizeMultimeterReadingPrompt = ai.definePrompt({
  name: 'recognizeMultimeterReadingPrompt',
  input: {schema: RecognizeMultimeterReadingInputSchema},
  output: {schema: RecognizeMultimeterReadingOutputSchema},
  prompt: `You are an expert in reading multimeter displays. Determine the reading of the multimeter in this image.

Pay extremely close attention to the position of the decimal point. If the decimal point is at the beginning of a number like .408, the reading should be interpreted as 0.408.

Here is the image of the multimeter display:

{{media url=photoDataUri}}

Return the information in JSON format.`,
});

// Define the Genkit flow
const recognizeMultimeterReadingFlow = ai.defineFlow(
  {
    name: 'recognizeMultimeterReadingFlow',
    inputSchema: RecognizeMultimeterReadingInputSchema,
    outputSchema: RecognizeMultimeterReadingOutputSchema,
  },
  async input => {
    const {output} = await recognizeMultimeterReadingPrompt(input);
    return output!;
  }
);
