"""Offline face detector. No network or file storage."""
import cv2
import numpy as np


def detect_face(frame):
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    if np.percentile(gray, 90) < 45:
        raise ValueError("Increase lighting before capture")
    edges = cv2.Canny(cv2.GaussianBlur(gray, (5, 5), 0), 35, 110)
    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    for contour in sorted(contours, key=cv2.contourArea, reverse=True)[:30]:
        if cv2.contourArea(contour) < gray.size * .13:
            break
        corners = cv2.approxPolyDP(contour, .025 * cv2.arcLength(contour, True), True)
        if len(corners) != 4 or not cv2.isContourConvex(corners):
            continue
        points = corners.reshape(4, 2).astype(np.float32)
        if cv2.contourArea(points, oriented=True) < 0:
            points = points[::-1]
        points = np.roll(points, -points.sum(axis=1).argmin(), axis=0)
        target = np.float32([[0, 0], [299, 0], [299, 299], [0, 299]])
        matrix = cv2.getPerspectiveTransform(points, target)
        warped = cv2.warpPerspective(frame, matrix, (300, 300))
        lines = cv2.Canny(warped, 40, 100)
        if any(m[k-14:k+14].max() < 25 for m in (lines.mean(0), lines.mean(1)) for k in (100, 200)):
            continue
        samples = [np.median(warped[y-16:y+16, x-16:x+16], (0, 1))[::-1].tolist()
                   for y in (50, 150, 250) for x in (50, 150, 250)]
        return {"corners": points.tolist(), "rgb": samples}
    raise ValueError("Align the entire grid or mark corners manually")
