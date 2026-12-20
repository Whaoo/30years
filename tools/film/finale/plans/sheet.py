import cv2, numpy as np, sys
fs=sys.argv[2:]; im=[cv2.resize(cv2.imread(f),(640,360),interpolation=cv2.INTER_AREA) for f in fs]
while len(im)%2: im.append(np.zeros_like(im[0]))
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(im[i:i+2]) for i in range(0,len(im),2)]),[cv2.IMWRITE_JPEG_QUALITY,88])
