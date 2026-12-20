// Scale the vertical view on narrow screens while keeping the desktop framing.
export function ironSightFov(aspect,vertical=25){
  const portrait=Math.min(1.65,Math.max(1,1/Math.sqrt(Math.max(aspect,.1))));
  return 2*Math.atan(Math.tan(vertical*Math.PI/360)*portrait)*180/Math.PI;
}

// Keep the previous preview module compatible with this helper.
export {ironSightFov as ppshSightFov};

export function ppshSightPose(sights,position,target,aspect){
  const axis=target.clone().sub(position).normalize();
  const post=sights.getObjectByName('P41_Post');
  if(post){
    // Keep the tip on the centre pixel when the eye sits just above the cover.
    const delta=post.getWorldPosition(target.clone()).sub(target);
    target.addScaledVector(axis,delta.dot(axis));
  }
  position.addScaledVector(axis,-.34);
  position.y+=.018;
  return {position,target,fov:ironSightFov(aspect)};
}
