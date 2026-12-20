// Camera-only framing for the PPSh preview. Both views use the original sight anchors.
export function ppshSightFov(aspect){
  const portrait=Math.min(1.65,Math.max(1,1/Math.sqrt(Math.max(aspect,.1))));
  return 2*Math.atan(Math.tan(12.5*Math.PI/180)*portrait)*180/Math.PI;
}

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
  return {position,target,fov:ppshSightFov(aspect)};
}
