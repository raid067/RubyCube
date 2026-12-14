import numpy as np
import pytest
from vision import detect_face


def test_grid():
    frame = np.zeros((400, 400, 3), np.uint8)
    with pytest.raises(ValueError, match="lighting"):
        detect_face(frame)
    frame[50:350, 50:350] = 90
    for y in range(55, 350, 100):
        for x in range(55, 350, 100):
            frame[y:y+90, x:x+90] = [0, 170, 255]
    assert detect_face(frame)["rgb"] == [[255, 170, 0]] * 9
