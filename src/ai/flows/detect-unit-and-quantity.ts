'use server';

/**
 * @fileOverview Detects the unit and quantity being measured from an image of a multimeter display.
 *
 * - detectUnitAndQuantity - A function that takes an image data URI and returns the detected unit and quantity.
 * - DetectUnitAndQuantityInput - The input type for the detectUnitAndQuantity function.
 * - DetectUnitAndQuantityOutput - The return type for the detectUnitAndQuantity function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectUnitAndQuantityInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a multimeter display, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type DetectUnitAndQuantityInput = z.infer<typeof DetectUnitAndQuantityInputSchema>;

const DetectUnitAndQuantityOutputSchema = z.object({
  quantity: z.string().describe('The physical quantity being measured (e.g., voltage, current, resistance).'),
  unit: z.string().describe('The unit of measurement (e.g., V, A, Ohm).'),
});
export type DetectUnitAndQuantityOutput = z.infer<typeof DetectUnitAndQuantityOutputSchema>;

export async function detectUnitAndQuantity(input: DetectUnitAndQuantityInput): Promise<DetectUnitAndQuantityOutput> {
  return detectUnitAndQuantityFlow(input);
}

const prompt = ai.definePrompt({
  name: 'detectUnitAndQuantityPrompt',
  input: {schema: DetectUnitAndQuantityInputSchema},
  output: {schema: DetectUnitAndQuantityOutputSchema},
  prompt: `You are an expert in interpreting multimeter displays.

  Analyze the image of the multimeter display and identify the physical quantity being measured and its unit.

  Here is the image of the multimeter display:
  {{media url=photoDataUri}}

  Return the quantity and unit in a JSON format.
  `,
});

const detectUnitAndQuantityFlow = ai.defineFlow(
  {
    name: 'detectUnitAndQuantityFlow',
    inputSchema: DetectUnitAndQuantityInputSchema,
    outputSchema: DetectUnitAndQuantityOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
