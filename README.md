# Meter Reader: Making Multimeters Accessible
This web app captures multimeter displays using your device's camera and converts the reading to audio output, and outputs it in CSV format.  
This CSV file can be saved locally and accessed anytime for replay.  

# Demonstration Video:
Please note that the echo was a problem on OBS's side; the output is fine in regular usage.

https://github.com/user-attachments/assets/e39e356c-7be5-424d-a289-ba7ced26debf

## Dependencies:
[nodejs](https://nodejs.org/en/download/)

## Build it locally:

1. Clone this repo:
```

git clone https://github.com/AnshumaanMishra/MeterReader

```
Add your Gemini API key in an `.env` file like 
```

GEMINI_API_KEY=<your-key-here>

```
2. Install the dependencies:
```

cd MeterReader
npm install

```
3. Run the app:
```

npm run dev

```

This should start the app at `http://localhost:5000` (Or some other port if that is busy)
Go to that URL from any browser, and the app should start.


