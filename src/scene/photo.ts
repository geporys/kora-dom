import { Matrix4, Quaternion, Vector3 } from 'three';

// Where the camera stood for the photo of the finished frame of БП-90 (photo 7 in the catalogue),
// solved from the feet of the posts and the ends of the walls. House coordinates, metres; the
// error is under 2 px in a picture 1280 px wide.
export const PHOTO = { width: 1280, height: 960, focal: 1048.8 };
const POSITION = new Vector3(19.494, 1.318, 14.242);
const YAW = -0.7728;
const PITCH = 0.0429;
const ROLL = -0.0368;

export const photoPose = () => {
  const forward = new Vector3(
    Math.sin(YAW) * Math.cos(PITCH),
    Math.sin(PITCH),
    -Math.cos(YAW) * Math.cos(PITCH)
  );
  const side = new Vector3(Math.cos(YAW), 0, Math.sin(YAW));
  const above = new Vector3().crossVectors(side, forward);
  const right = side.clone().multiplyScalar(Math.cos(ROLL)).addScaledVector(above, Math.sin(ROLL));
  const up = above.multiplyScalar(Math.cos(ROLL)).addScaledVector(side, -Math.sin(ROLL));
  const matrix = new Matrix4().makeBasis(right, up, forward.negate());
  return { position: POSITION.clone(), quaternion: new Quaternion().setFromRotationMatrix(matrix) };
};
