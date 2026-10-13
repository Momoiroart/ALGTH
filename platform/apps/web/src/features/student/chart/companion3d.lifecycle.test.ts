import * as THREE from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mountCompanion } from './companion3d';
const state = vi.hoisted(()=>({ resolve: null as unknown as (models: unknown)=>void, reject:null as unknown as (e:Error)=>void,
  release:vi.fn(), renderDispose:vi.fn(), loopDispose:vi.fn(), idle:vi.fn(), load:vi.fn(), remove:vi.fn() }));
vi.mock('three',async original=>({...await original<typeof THREE>(),WebGLRenderer:class {
  outputColorSpace=''; forceContextLoss(){} dispose(){state.renderDispose();} render(){}
}}));
vi.mock('@algorithmics/stage3d',()=>({antialiasFor:()=>true,createRenderLoop:(o:{onReady:()=>void})=>{
  queueMicrotask(o.onReady);return {dispose:state.loopDispose,idle:state.idle,probe(){},wake(){}};
}}));
vi.mock('../../auth/journey/models',()=>({loadModels:()=>{state.load();return {promise:new Promise((resolve,reject)=>{state.resolve=resolve;state.reject=reject;}),dispose:state.release};},
  createModelDecoder:vi.fn(),disposeModels:vi.fn()}));
beforeEach(()=>{vi.clearAllMocks();vi.useFakeTimers();vi.stubGlobal('document',{createElement:()=>({setAttribute(){},remove:state.remove})});});
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();});
const host=()=>({appendChild:vi.fn(),clientWidth:500,clientHeight:420}) as unknown as HTMLElement;
const options=()=>({friend:'wun' as const,form:'base' as const,paused:true,ready:vi.fn(),failed:vi.fn(),earnedUnavailable:vi.fn()});
const settle=async()=>{for(let i=0;i<5;i++)await Promise.resolve();};
it('retains the base scene when the earned accessory is unavailable',async()=>{
  const h=host(),o={...options(),form:'evolved' as const};const stage=mountCompanion(h,o);
  const scene=new THREE.Group(); scene.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()));
  state.resolve({wun:{scene,animations:[]}});await settle();
  expect(o.earnedUnavailable).toHaveBeenCalledOnce();expect(h.appendChild).toHaveBeenCalledOnce();expect(state.load).toHaveBeenCalledOnce();expect(o.failed).not.toHaveBeenCalled();stage.dispose();
});
it('cancels a pending base load and suppresses late ready/error callbacks',async()=>{
  const o=options(),stage=mountCompanion(host(),o);stage.dispose();stage.dispose();state.resolve({});await settle();
  expect(state.release).toHaveBeenCalledOnce();expect(state.renderDispose).toHaveBeenCalledOnce();expect(o.ready).not.toHaveBeenCalled();expect(o.failed).not.toHaveBeenCalled();
});
it('reports a base load failure and disposes before any loop exists',async()=>{
  const o=options();mountCompanion(host(),o);state.reject(new Error('synthetic'));await settle();
  expect(o.failed).toHaveBeenCalledOnce();expect(state.release).toHaveBeenCalledOnce();expect(state.remove).toHaveBeenCalledOnce();
});
it('respects initial pause, caller resume and idempotent disposal after ready',async()=>{
  const o=options(),stage=mountCompanion(host(),o),scene=new THREE.Group();scene.add(new THREE.Mesh(new THREE.BoxGeometry(1,2,1),new THREE.MeshBasicMaterial()));
  state.resolve({wun:{scene,animations:[]}});await settle();expect(o.ready).toHaveBeenCalledWith(false);expect(state.idle).toHaveBeenLastCalledWith(null);
  stage.greet();stage.setPaused(false);expect(state.idle).toHaveBeenLastCalledWith(expect.any(Function));stage.setPaused(true);expect(state.idle).toHaveBeenLastCalledWith(null);
  stage.dispose();stage.dispose();expect(state.loopDispose).toHaveBeenCalledOnce();expect(state.release).toHaveBeenCalledOnce();
});
it('times out a stalled load without retaining the canvas',async()=>{
  const o=options();mountCompanion(host(),o);await vi.advanceTimersByTimeAsync(20000);expect(o.failed).toHaveBeenCalledOnce();expect(state.remove).toHaveBeenCalledOnce();
});
