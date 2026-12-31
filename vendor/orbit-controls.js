(() => {
  'use strict';
  THREE.OrbitControls=class extends THREE.EventDispatcher {
    constructor(camera,element){
      super();this.object=camera;this.domElement=element;this.target=new THREE.Vector3();
      this.enabled=true;this.enableDamping=true;this.dampingFactor=.06;
      this.rotateSpeed=1;this.zoomSpeed=1;this.panSpeed=1;this.minDistance=1;this.maxDistance=Infinity;
      this.theta=0;this.phi=0;this.zoom=1;this.pan=new THREE.Vector3();
      this.pointers=new Map();this.last=new THREE.Vector3(Infinity,Infinity,Infinity);
      const points=this.pointers;
      const metrics=()=>{
        const p=[...points.values()];
        if(p.length<2)return null;
        return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};
      };
      element.style.touchAction='none';
      element.addEventListener('pointerdown',e=>{
        if(!this.enabled)return;
        points.set(e.pointerId,{x:e.clientX,y:e.clientY,button:e.button});
        element.setPointerCapture(e.pointerId);
      });
      element.addEventListener('pointermove',e=>{
        const p=points.get(e.pointerId);if(!p||!this.enabled)return;
        const before=metrics(),dx=e.clientX-p.x,dy=e.clientY-p.y;
        p.x=e.clientX;p.y=e.clientY;
        const after=metrics(),height=Math.max(1,element.clientHeight);
        if(before&&after){
          if(before.d&&after.d)this.zoom*=before.d/after.d;
          this.panBy(after.x-before.x,after.y-before.y,height);
        }else if(p.button===2||p.button===1){
          this.panBy(dx,dy,height);
        }else{
          this.theta-=2*Math.PI*dx/height*this.rotateSpeed;
          this.phi-=2*Math.PI*dy/height*this.rotateSpeed;
        }
      });
      const end=e=>points.delete(e.pointerId);
      for(const name of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(name,end);
      element.addEventListener('wheel',e=>{
        if(!this.enabled)return;e.preventDefault();
        this.zoom*=Math.exp(Math.max(-1,Math.min(1,e.deltaY*.001*this.zoomSpeed)));
      },{passive:false});
      element.addEventListener('contextmenu',e=>e.preventDefault());
    }
    panBy(dx,dy,height){
      const dist=this.object.position.distanceTo(this.target);
      const unit=2*dist*Math.tan(this.object.fov*Math.PI/360)/height*this.panSpeed;
      const right=new THREE.Vector3(1,0,0).applyQuaternion(this.object.quaternion);
      const up=new THREE.Vector3(0,1,0).applyQuaternion(this.object.quaternion);
      this.pan.addScaledVector(right,-dx*unit).addScaledVector(up,dy*unit);
    }
    update(){
      const offset=this.object.position.clone().sub(this.target);
      const s=new THREE.Spherical().setFromVector3(offset);
      const f=this.enableDamping?this.dampingFactor:1;
      s.theta+=this.theta*f;s.phi=Math.max(.0001,Math.min(Math.PI-.0001,s.phi+this.phi*f));
      s.radius=Math.max(this.minDistance,Math.min(this.maxDistance,s.radius*Math.pow(this.zoom,f)));
      this.target.addScaledVector(this.pan,f);
      this.object.position.copy(this.target).add(offset.setFromSpherical(s));
      this.object.lookAt(this.target);
      this.theta*=1-f;this.phi*=1-f;this.zoom=Math.pow(this.zoom,1-f);this.pan.multiplyScalar(1-f);
      if(this.last.distanceToSquared(this.object.position)>1e-8){
        this.last.copy(this.object.position);this.dispatchEvent({type:'change'});
      }
    }
  };
})();
