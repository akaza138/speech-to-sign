from ultralytics import YOLO
import cv2
import serial
import time

# Load YOLOv8 model
model = YOLO('yolov8n.pt')

# Start webcam
cap = cv2.VideoCapture(0)

# Connect to Arduino
ser = serial.Serial('COM4', 9600, timeout=1)
time.sleep(2)  # wait for Arduino reset
print("Connected to Arduino on", ser.port)

def control_relay(state):
    ser.write((state + '\n').encode())
    time.sleep(0.1)

while True:
    ret, frame = cap.read()
    if not ret:
        break

    # Run YOLO inference
    results = model(frame)
    annotated_frame = results[0].plot()

    # Show the detection results
    cv2.imshow("YOLOv8 Detection", annotated_frame)

    # Process detections
    for result in results:
        for box in result.boxes:
            cls = int(box.cls[0])
            label = model.model.names[cls]

            if label == 'person':
                print("Human detected! -> Relay OFF")
                control_relay("OFF")   # cut current
            elif label in ['cat', 'dog', 'cow', 'horse', 'sheep', 'bird']:
                print(f"Animal detected: {label} -> Relay ON")
                control_relay("ON")    # allow current

    # Exit on pressing 'q'
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# Cleanup
cap.release()
cv2.destroyAllWindows()
ser.close()