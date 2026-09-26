import { test } from 'vitest';
import assert from 'node:assert/strict';
import {createServer, request} from 'node:http';
import {connect} from 'node:net';
import {randomUUID} from 'node:crypto';
import {bindCreate,localSocket,withDockerProxy} from './docker-loopback.mjs';
test('local transports only',()=>{
 assert.equal(localSocket('npipe:////./pipe/docker_engine'),'\\\\.\\pipe\\docker_engine');
 assert.equal(localSocket('unix:///tmp/docker.sock'),'/tmp/docker.sock');
 assert.throws(()=>localSocket('tcp://localhost:2375'));
});
test('known project rewrites explicit bindings and preserves other fields',()=>{
 const value={Image:'fixture',HostConfig:{PortBindings:{'80/tcp':[{HostIp:'',HostPort:'54321'}]},Memory:123}};
 const result=JSON.parse(bindCreate(JSON.stringify(value),'/v1.47/containers/create?name=supabase_kong_algorithmics-thailand'));
 assert.equal(result.HostConfig.PortBindings['80/tcp'][0].HostIp,'127.0.0.1');
 assert.equal(result.HostConfig.Memory,123);assert.equal(result.Image,'fixture');assert.equal(result.HostConfig.PortBindings['80/tcp'][0].HostPort,'54321');
});
test('unexpected publications and host networking fail closed',()=>{
 for(const value of [{HostConfig:{PortBindings:{'80/tcp':[{HostIp:'',HostPort:'80'}]}}},{HostConfig:{PublishAllPorts:true}},{HostConfig:{NetworkMode:'host'}}]) assert.throws(()=>bindCreate(JSON.stringify(value),'/containers/create?name=other'));
 assert.equal(bindCreate('{"Image":"fixture"}','/containers/create?name=other'),'{"Image":"fixture"}');
});
test('proxy forwards streamed HTTP and attach upgrades and rewrites creation',async()=>{
 const path=process.platform==='win32'?`\\\\.\\pipe\\fixture-${randomUUID()}`:`/tmp/fixture-${randomUUID()}.sock`;
 let captured;
 const connections=new Set();
 const upstream=createServer(async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;captured=body;res.write('first');setTimeout(()=>res.end('second'),5)});
 upstream.on('connection',s=>{connections.add(s);s.on('close',()=>connections.delete(s))});
 upstream.on('upgrade',(req,socket,head)=>{socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n');socket.on('data',chunk=>socket.write(chunk));if(head.length)socket.write(head)});
 await new Promise(resolve=>upstream.listen(path,resolve));
 try{await withDockerProxy(path,async host=>{
  const result=await new Promise((resolve,reject)=>{const req=request({socketPath:localSocket(host),timeout:3000,path:'/v1.47/containers/create?name=x_algorithmics-thailand',method:'POST'},res=>{let body='';res.on('data',c=>body+=c);res.on('end',()=>resolve(body))});req.on('timeout',()=>req.destroy(new Error('HTTP fixture timed out')));req.on('error',reject);req.end('{"HostConfig":{"PortBindings":{"80/tcp":[{"HostIp":"","HostPort":"54321"}]}}}');});
  assert.equal(result,'firstsecond');assert.equal(JSON.parse(captured).HostConfig.PortBindings['80/tcp'][0].HostIp,'127.0.0.1');
  await new Promise((resolve,reject)=>{const socket=connect(localSocket(host));socket.setTimeout(3000,()=>socket.destroy(new Error('Upgrade fixture timed out')));let data='';socket.on('connect',()=>socket.write('POST /v1.47/containers/id/attach HTTP/1.1\r\nHost: docker\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\nping'));socket.on('error',reject);socket.on('data',chunk=>{data+=chunk;if(data.includes('ping')){socket.destroy();resolve()}});});
 });}finally{for(const s of connections)s.destroy();await new Promise(resolve=>upstream.close(resolve));}
});

test.skipIf(process.platform === 'win32')('attach preserves output after client half-closes its input',async()=>{
 const {createServer:netServer}=await import('node:net');
 const path=process.platform==='win32'?`\\\\.\\pipe\\fixture-${randomUUID()}`:`/tmp/fixture-${randomUUID()}.sock`;
 const sockets=new Set();
 const upstream=netServer({allowHalfOpen:true},socket=>{sockets.add(socket);socket.on('error',()=>{});socket.on('data',()=>{});socket.on('end',()=>setTimeout(()=>socket.end('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\nafter-eof'),20));});
 await new Promise(resolve=>upstream.listen(path,resolve));
 try{await withDockerProxy(path,host=>new Promise((resolve,reject)=>{
  const socket=connect({path:localSocket(host),allowHalfOpen:true});let output='';
  socket.setTimeout(1000,()=>socket.destroy(new Error('half-close timeout')));
  socket.on('connect',()=>socket.end('POST /v1.47/containers/id/attach HTTP/1.1\r\nHost: docker\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n'));
  socket.on('data',chunk=>output+=chunk);socket.on('error',reject);socket.on('end',()=>{socket.destroy();try{assert.match(output,/after-eof/);resolve()}catch(e){reject(e)}});
 }));}finally{for(const s of sockets)s.destroy();await new Promise(resolve=>upstream.close(resolve));}
},4000);

test('exec upgrades returned to an ordinary HTTP request are forwarded',async()=>{
 const path=process.platform==='win32'?`\\\\.\\pipe\\fixture-${randomUUID()}`:`/tmp/fixture-${randomUUID()}.sock`;
 const sockets=new Set();const upstream=createServer((req,res)=>{res.socket.end('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\nexec-output')});
 upstream.on('connection',s=>sockets.add(s));await new Promise(resolve=>upstream.listen(path,resolve));
 try{await withDockerProxy(path,host=>new Promise((resolve,reject)=>{
 const req=request({socketPath:localSocket(host),path:'/v1.47/exec/id/start',method:'POST',timeout:1000});
 req.on('timeout',()=>req.destroy(new Error('exec upgrade timeout')));req.on('error',reject);
 req.on('upgrade',(res,socket,head)=>{let output=head.toString();socket.on('data',chunk=>output+=chunk);socket.on('end',()=>{socket.destroy();try{assert.match(output,/exec-output/);resolve()}catch(e){reject(e)}})});req.end('{}');
 }));}finally{for(const s of sockets)s.destroy();await new Promise(resolve=>upstream.close(resolve));}
},4000);


test('wait response headers reach caller before the container exits',async()=>{
 const path=process.platform==='win32'?`\\\\.\\pipe\\fixture-${randomUUID()}`:`/tmp/fixture-${randomUUID()}.sock`;
 const sockets=new Set();let finish;
 const upstream=createServer((req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.flushHeaders();finish=()=>res.end('{"StatusCode":0}')});
 upstream.on('connection',s=>sockets.add(s));await new Promise(resolve=>upstream.listen(path,resolve));
 try{await withDockerProxy(path,host=>new Promise((resolve,reject)=>{
 const req=request({socketPath:localSocket(host),path:'/v1.55/containers/id/wait',method:'POST',timeout:1000},res=>{finish();let body='';res.on('data',c=>body+=c);res.on('end',()=>{try{assert.equal(JSON.parse(body).StatusCode,0);resolve()}catch(e){reject(e)}})});
 req.on('timeout',()=>req.destroy(new Error('wait headers timeout')));req.on('error',reject);req.end();
 }));}finally{for(const s of sockets)s.destroy();await new Promise(resolve=>upstream.close(resolve));}
},4000);
