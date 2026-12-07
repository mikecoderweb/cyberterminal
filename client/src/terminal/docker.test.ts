import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dockerFolder, stateOf } from './docker';
import { createShell, execute } from './shell';

const shell = (spec = {}, files = {}) => createShell(dockerFolder(spec, files), 'docker');
const out = (s: ReturnType<typeof shell>, line: string) => execute(s, line).output;

test('run pulls on demand; hello-world and one-off commands', () => {
  const s = shell();
  const first = out(s, 'docker run hello-world');
  assert.match(first, /Unable to find image 'hello-world:latest' locally/);
  assert.match(first, /Hello from Docker!/);
  assert.match(out(s, 'docker run alpine echo hi'), /Pulling from library\/alpine[\s\S]*\nhi$/);
  assert.equal(out(s, 'docker run alpine echo again'), 'again');
  assert.equal(out(s, 'docker run alpine cat /etc/os-release').includes('Alpine'), true);
  const missing = execute(s, 'docker run nosuchimage');
  assert.equal(missing.ok, false);
  assert.match(missing.output, /pull access denied/);
  assert.match(out(s, 'docker ps -a'), /hello-world[\s\S]*Exited \(0\)/);
  assert.equal(out(s, 'docker ps'), 'CONTAINER ID   IMAGE   COMMAND   CREATED   STATUS   PORTS   NAMES'.replace(/ {3}/g, '   '));
});

test('detached nginx with ports, curl, logs, exec, stop, start, rm', () => {
  const s = shell({ images: [{ name: 'nginx' }] });
  const id = out(s, 'docker run -d --name web -p 8080:80 nginx');
  assert.equal(id.length, 64);
  assert.match(out(s, 'docker ps'), /web\b/);
  assert.match(out(s, 'docker ps'), /0\.0\.0\.0:8080->80\/tcp/);
  assert.match(out(s, 'curl localhost:8080'), /Welcome to nginx!/);
  assert.equal(execute(s, 'curl localhost:9999').ok, false);
  assert.match(out(s, 'docker logs web'), /ready for start up/);
  assert.match(out(s, 'docker exec web cat /usr/share/nginx/html/index.html'), /Welcome to nginx/);
  assert.equal(out(s, 'docker exec web whoami'), 'root');
  const clash = execute(s, 'docker run -d --name web nginx');
  assert.equal(clash.ok, false);
  assert.match(clash.output, /already in use/);
  const port = execute(s, 'docker run -d --name web2 -p 8080:80 nginx');
  assert.match(port.output, /port is already allocated/);
  assert.match(execute(s, 'docker rm web').output, /stop the container before removing/);
  assert.equal(out(s, 'docker stop web'), 'web');
  assert.equal(execute(s, 'curl localhost:8080').ok, false);
  assert.match(execute(s, 'docker exec web ls').output, /is not running/);
  assert.equal(out(s, 'docker start web'), 'web');
  assert.equal(out(s, 'docker stop web'), 'web');
  assert.equal(out(s, 'docker rm web'), 'web');
  assert.equal(stateOf(s).containers.length, 0);
  assert.match(execute(s, 'docker logs nope').output, /No such container: nope/);
});

test('env variables, mysql needs a password, rmi respects containers', () => {
  const s = shell({ images: [{ name: 'alpine' }, { name: 'mysql' }] });
  assert.match(out(s, 'docker run -e MODE=prod alpine env'), /MODE=prod/);
  out(s, 'docker run -d --name db mysql');
  assert.match(out(s, 'docker ps -a'), /Exited \(1\)/);
  assert.match(out(s, 'docker logs db'), /MYSQL_ROOT_PASSWORD/);
  out(s, 'docker rm db');
  out(s, 'docker run -d --name db -e MYSQL_ROOT_PASSWORD=secret mysql');
  assert.match(out(s, 'docker ps'), /db/);
  assert.match(execute(s, 'docker rmi mysql').output, /is using its image/);
  out(s, 'docker rm -f db');
  assert.match(out(s, 'docker rmi mysql'), /Untagged: mysql:latest/);
  assert.match(out(s, 'docker images'), /alpine/);
  assert.match(out(s, 'docker inspect web').length === 0 ? '' : execute(s, 'docker inspect nothing').output, /No such object/);
});

test('build from a Dockerfile, run the result, interactive shell', () => {
  const s = shell({ images: [{ name: 'alpine' }] }, { Dockerfile: 'FROM alpine\nCOPY app.sh /app.sh\nRUN chmod +x /app.sh\nCMD ["sh", "/app.sh"]\n', 'app.sh': 'echo "hello from myapp"\n' });
  assert.match(out(s, 'docker build -t myapp .'), /FINISHED[\s\S]*naming to docker.io\/library\/myapp:latest/);
  assert.match(out(s, 'docker images'), /myapp/);
  assert.equal(out(s, 'docker run myapp'), 'hello from myapp');
  assert.match(execute(createShell({}, 'docker'), 'docker build .').output, /failed to read dockerfile/);
  out(s, 'docker run -d --name box alpine sleep 300');
  assert.equal(execute(s, 'docker exec -it box sh').ok, true);
  assert.ok(s.session);
  assert.equal(out(s, 'whoami'), 'root');
  assert.match(out(s, 'cat /etc/os-release'), /Alpine/);
  out(s, 'exit');
  assert.equal(s.session, undefined);
});

test('compose up/ps/down and networks/volumes', () => {
  const yaml = 'services:\n  web:\n    image: nginx\n    ports:\n      - "8081:80"\n  cache:\n    image: redis\n';
  const s = shell({}, { app: { 'docker-compose.yml': yaml } });
  out(s, 'cd app');
  const up = out(s, 'docker compose up -d');
  assert.match(up, /Container app-web-1\s+Started/);
  assert.match(out(s, 'docker compose ps'), /app-cache-1/);
  assert.match(out(s, 'curl localhost:8081'), /Welcome to nginx/);
  assert.match(out(s, 'docker network ls'), /app_default/);
  assert.match(out(s, 'docker compose down'), /Removed/);
  assert.equal(stateOf(s).containers.length, 0);
  assert.equal(out(s, 'docker volume create data'), 'data');
  assert.match(out(s, 'docker volume ls'), /data/);
  assert.match(execute(s, 'docker volume create data').output, /already exists/);
  assert.match(execute(s, 'docker nonsense').output, /is not a docker command/);
});
