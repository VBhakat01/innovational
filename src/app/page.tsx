
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { recognizeMultimeterReading } from "@/ai/flows/recognize-multimeter-reading";
import {
  Camera,
  Download,
  Upload,
  Play,
  LoaderCircle,
  CircuitBoard,
  Square,
  Volume2,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

type Reading = {
  timestamp: string;
  value: string;
  quantity: string;
  unit: string;
};

const quantities = {
  Voltage: ['V', 'mV'],
  Current: ['A', 'mA', 'µA'],
  Resistance: ['Ω', 'kΩ', 'MΩ'],
  Capacitance: ['F', 'µF', 'nF', 'pF'],
  Frequency: ['Hz', 'kHz', 'MHz'],
  Temperature: ['°C', '°F'],
};

type Quantity = keyof typeof quantities;


export default function Home() {
  const { toast } = useToast();
  const [readings, setReadings] = useState<Reading[]>([]);
  const [mode, setMode] = useState<"manual" | "auto">("manual");
  const [isProcessing, setIsProcessing] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isReplayMode, setIsReplayMode] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [selectedQuantity, setSelectedQuantity] = useState<Quantity>("Voltage");
  const [selectedUnit, setSelectedUnit] = useState<string>("V");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const autoCaptureInterval = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);
  
  useEffect(() => {
    if (!isClient) return;

    const getCameraPermission = async () => {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
          });
          setHasCameraPermission(true);
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        } catch (error) {
          console.error("Error accessing camera:", error);
          setHasCameraPermission(false);
          toast({
            title: "Camera Error",
            description:
              "Could not access camera. Please check permissions and try again.",
            variant: "destructive",
          });
        }
      } else {
        setHasCameraPermission(false);
        toast({
          title: "Camera not supported",
          description:
            "Your browser does not support camera access.",
          variant: "destructive",
        });
      }
    };
    getCameraPermission();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [toast, isClient]);
  
  useEffect(() => {
    const units = quantities[selectedQuantity];
    if (!units.includes(selectedUnit)) {
      setSelectedUnit(units[0]);
    }
  }, [selectedQuantity, selectedUnit]);


  const speak = useCallback(
    (text: string) => {
      if (!("speechSynthesis" in window)) {
        toast({ title: "Speech not supported", variant: "destructive" });
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      window.speechSynthesis.speak(utterance);
    },
    [toast]
  );
  
  const handleCapture = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setIsProcessing(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    context?.drawImage(video, 0, 0, canvas.width, canvas.height);

    const photoDataUri = canvas.toDataURL("image/jpeg");

    try {
      const result = await recognizeMultimeterReading({ photoDataUri });
      if (result && result.reading) {
        const newReading: Reading = {
          timestamp: new Date().toISOString(),
          value: result.reading,
          quantity: selectedQuantity,
          unit: selectedUnit,
        };
        setReadings((prev) => [newReading, ...prev]);
        speak(`${selectedQuantity} is ${result.reading} ${selectedUnit}`);
      } else {
        throw new Error("Could not recognize reading.");
      }
    } catch (error) {
      console.error("AI recognition error:", error);
      toast({
        title: "Recognition Failed",
        description: "Could not read the display. Please try again.",
        variant: "destructive",
      });
      speak("Recognition failed.");
    } finally {
      setIsProcessing(false);
    }
  }, [speak, toast, selectedQuantity, selectedUnit]);

  useEffect(() => {
    if (mode === "auto" && !isProcessing) {
      autoCaptureInterval.current = setInterval(() => {
        handleCapture();
      }, 5000);
    } else {
      if (autoCaptureInterval.current) {
        clearInterval(autoCaptureInterval.current);
      }
    }
    return () => {
      if (autoCaptureInterval.current) {
        clearInterval(autoCaptureInterval.current);
      }
    };
  }, [mode, handleCapture, isProcessing]);

  const handleDownloadCSV = () => {
    const headers = "Timestamp,Value,Quantity,Unit";
    const csvContent =
      headers +
      "\n" +
      readings
        .map((r) => `${r.timestamp},${r.value},${r.quantity},${r.unit}`)
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "multireader_log.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReplayClick = () => {
    fileInputRef.current?.click();
  };
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split("\n");
      const headers = lines[0].split(",").map(h => h.trim());
      const expectedHeaders = ["Timestamp", "Value", "Quantity", "Unit"];

      if (JSON.stringify(headers) !== JSON.stringify(expectedHeaders)) {
          toast({ title: "Invalid CSV format", variant: "destructive" });
          return;
      }
      
      const newReadings: Reading[] = lines
        .slice(1)
        .filter((line) => line.trim() !== "")
        .map((line) => {
          const [timestamp, value, quantity, unit] = line.split(",");
          return { timestamp, value, quantity, unit };
        });
      setReadings(newReadings.reverse()); // Show newest first
      setIsReplayMode(true);
      toast({ title: "CSV Loaded", description: `Loaded ${newReadings.length} readings.` });
    };
    reader.readAsText(file);
    if(event.target) event.target.value = ""; // Reset file input
  };
  
  const handleReplayAll = () => {
    if (readings.length === 0) return;
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
    }

    let i = readings.length - 1;
    speak("Starting replay of captured data.");
    const replayInterval = setInterval(() => {
        if (i >= 0) {
            const r = readings[i];
            speak(`${r.quantity} is ${r.value} ${r.unit}`);
            i--;
        } else {
            clearInterval(replayInterval);
            speak("Replay finished.");
             if (hasCameraPermission) {
                const getCamera = async () => {
                  try {
                    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
                    if (videoRef.current) {
                      videoRef.current.srcObject = stream;
                    }
                  } catch (error) {
                    console.error("Error restarting camera:", error);
                  }
                };
                getCamera();
            }
        }
    }, 2000);
  };

  const lastReading = readings[0] || null;

  if (!isClient) {
    return null;
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <header className="p-4 border-b border-border flex items-center gap-4 sticky top-0 bg-background/95 backdrop-blur-sm z-10">
        <CircuitBoard className="w-8 h-8 text-accent" />
        <h1 className="text-3xl font-bold font-headline">MultiReader</h1>
      </header>

      <main className="flex-1 p-4 md:p-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-8">
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Live View</CardTitle>
                <CardDescription>Point your camera at the multimeter display.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="relative aspect-video bg-muted rounded-md overflow-hidden flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    aria-label="Live camera feed"
                  />
                  {isProcessing && (
                    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-primary-foreground">
                      <LoaderCircle className="w-12 h-12 animate-spin text-primary" />
                      <p className="mt-4 font-semibold">Reading Display...</p>
                    </div>
                  )}
                  {hasCameraPermission === false && (
                    <div className="absolute inset-0 bg-muted flex flex-col items-center justify-center text-muted-foreground p-4">
                      <Alert variant="destructive">
                        <AlertTitle>Camera Access Denied</AlertTitle>
                        <AlertDescription>
                          Please enable camera permissions in your browser settings to use this feature.
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                  {hasCameraPermission === null && (
                    <div className="absolute inset-0 bg-muted flex flex-col items-center justify-center text-muted-foreground">
                      <Camera className="w-12 h-12" />
                      <p className="mt-2">Waiting for camera permission...</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Last Reading</CardTitle>
                <CardDescription>The most recently captured value.</CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                {lastReading ? (
                  <div>
                    <p className="text-6xl md:text-8xl font-bold font-mono text-accent">
                      {lastReading.value}
                    </p>
                    <p className="text-2xl text-muted-foreground mt-2">
                      {lastReading.quantity} ({lastReading.unit})
                    </p>
                  </div>
                ) : (
                  <div className="h-32 flex items-center justify-center">
                    <p className="text-muted-foreground">No readings yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Controls</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="quantity-select">Quantity</Label>
                      <Select value={selectedQuantity} onValueChange={(value) => setSelectedQuantity(value as Quantity)}>
                        <SelectTrigger id="quantity-select">
                          <SelectValue placeholder="Select quantity" />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.keys(quantities).map(q => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="unit-select">Unit</Label>
                      <Select value={selectedUnit} onValueChange={setSelectedUnit}>
                        <SelectTrigger id="unit-select">
                          <SelectValue placeholder="Select unit" />
                        </SelectTrigger>
                        <SelectContent>
                          {quantities[selectedQuantity].map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <Label htmlFor="auto-capture-mode" className="text-lg">
                    Auto Capture (5s)
                  </Label>
                  <Switch
                    id="auto-capture-mode"
                    checked={mode === "auto"}
                    onCheckedChange={(checked) =>
                      setMode(checked ? "auto" : "manual")
                    }
                    disabled={isProcessing || hasCameraPermission !== true}
                    aria-label="Toggle automatic capture mode"
                  />
                </div>
                <Button
                  onClick={handleCapture}
                  disabled={isProcessing || mode === "auto" || hasCameraPermission !== true}
                  className="w-full"
                  size="lg"
                  aria-live="polite"
                >
                  {isProcessing ? (
                    <LoaderCircle className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <Camera className="mr-2 h-5 w-5" />
                  )}
                  {mode === 'manual' ? 'Capture' : 'Auto Mode Active'}
                </Button>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                    <Button onClick={handleDownloadCSV} disabled={readings.length === 0} variant="secondary">
                        <Download className="mr-2 h-5 w-5" />
                        Download CSV
                    </Button>
                    <Button onClick={handleReplayClick} variant="secondary">
                        <Upload className="mr-2 h-5 w-5" />
                        Replay CSV
                    </Button>
                     <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept=".csv"
                    />
                </div>
                {isReplayMode && (
                    <Button onClick={handleReplayAll} className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                        <Volume2 className="mr-2 h-5 w-5" />
                        Replay All Readings
                    </Button>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Reading Log</CardTitle>
                <CardDescription>History of all captured readings.</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-96">
                  <Table>
                    <TableHeader className="sticky top-0 bg-card">
                      <TableRow>
                        <TableHead>Value</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead className="text-right">Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {readings.length > 0 ? (
                        readings.map((reading, index) => (
                          <TableRow key={index} aria-roledescription="Log entry">
                            <TableCell className="font-medium font-mono">
                              {reading.value} {reading.unit}
                            </TableCell>
                            <TableCell>{reading.quantity}</TableCell>
                            <TableCell className="text-right text-muted-foreground">
                              {new Date(reading.timestamp).toLocaleTimeString()}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={3} className="h-24 text-center">
                            No readings captured.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
    </div>
  );
}
