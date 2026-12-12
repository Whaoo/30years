import cv2, numpy as np, sys
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [cv2.resize(cv2.imread(f), (640, 360), interpolation=cv2.INTER_AREA) for f in files]
while len(ims) % cols: ims.append(np.zeros_like(ims[0]))
rows = [np.hstack(ims[i:i + cols]) for i in range(0, len(ims), cols)]
cv2.imwrite(out, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 86])
