# **App Name**: MultiReader

## Core Features:

- Live Image Capture: Capture image data from the user's selected camera.
- AI-Powered Digit Recognition: Make an API call to Gemini with the captured image to extract the numeric digits, the quantity, and unit being displayed. Use Gemini's 'tool' capability to include context like 'we are reading the display of a multimeter, which is likely to be a voltage, current, resistance, etc.' if needed to aid in reliable interpretation of results. Return result.
- Speech Output: Convert the recognized digits, quantity and units to speech output for real-time auditory feedback.
- CSV Data Logging: Store the recognized digits, quantity and unit, along with a timestamp, in a CSV file.
- Manual Capture Mode: Allow the user to manually trigger image capture, recognition, and data logging with a button click.
- Automatic Capture Mode: Automatically capture images, recognize data, and log to CSV every 5 seconds.
- CSV Replay: Enable users to replay and review previously captured data from CSV files. This allows loading and displaying historical multimeter readings within the app's UI.

## Style Guidelines:

- Primary color: Electric blue (#7DF9FF), evoking precision and technology.
- Background color: Dark gray (#28282B), providing contrast and reducing eye strain.
- Accent color: Neon green (#39FF14), for highlights and interactive elements, complementing the tech aesthetic.
- Font: 'Space Grotesk' (sans-serif) for both headlines and body text, ensuring clarity and a tech-forward appearance.
- Use clear and minimalist icons to represent functions like capture, record, and settings.
- Prioritize screen reader compatibility and keyboard navigation for accessibility. Use clear, semantic HTML structure and ARIA attributes.
- Subtle, non-distracting animations to indicate status changes or data capture events.