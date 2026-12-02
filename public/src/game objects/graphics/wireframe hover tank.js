//  Neon Patrol: a first-person wireframe game drawn with a single Graphics
//  object, which is cleared and drawn again every frame.
//
//  The world is 3D, and this example does its own perspective: every edge of
//  every model is turned into a line on the screen, and the Graphics object
//  draws it. A line is one quad, drawn with signed distance fields, so
//  hundreds of them are cheap, and they are smooth at every angle and width.
//  The sky and the ground are linear gradients, the planet is a radial one,
//  and the gauges on the dashboard are arcs. The Camera has a bloom effect
//  and a custom filter, for the look of an old vector monitor.
//
//  It plays itself until you press Space.
//  Left and Right turn, Up and Down drive, Space fires.

const WIDTH = 800;
const HEIGHT = 600;
const CENTER = WIDTH / 2;
const HORIZON = 280;
const FOCAL = 520;
const NEAR = 4;
const FOG = 1100;
const ARENA = 1300;

//  A font of straight lines, on a grid 4 wide and 6 high.
//  Each letter is a list of strokes, and each stroke is a list of points.
const FONT = {
    0: '00 40 46 06 00', 1: '11 20 26|16 36', 2: '00 40 43 03 06 46', 3: '00 40 46 06|03 43', 4: '00 03 43|40 46',
    5: '40 00 03 43 46 06', 6: '40 00 06 46 43 03', 7: '00 40 46', 8: '00 40 46 06 00|03 43', 9: '06 46 40 00 03 43',
    A: '06 02 20 42 46|03 43', B: '00 06 36 45 44 33 03|33 42 41 30 00', C: '40 00 06 46', D: '00 06 26 44 42 20 00',
    E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '40 00 06 46 43 23', H: '00 06|40 46|03 43', I: '00 40|20 26|06 46',
    J: '40 46 06 04', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40', O: '00 40 46 06 00',
    P: '06 00 40 43 03', Q: '00 40 46 06 00|24 46', R: '06 00 40 43 03|23 46', S: '40 00 03 43 46 06', T: '00 40|20 26',
    U: '00 06 46 40', V: '00 26 40', W: '00 06 23 46 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
    '-': '03 43'
};

Object.keys(FONT).forEach(key =>
{
    FONT[key] = FONT[key].split('|').map(stroke =>
    {
        const points = stroke.split(' ').flatMap(point => [ Number(point[0]), Number(point[1]) ]);
        const last = points.length - 2;
        const closed = (points[0] === points[last] && points[1] === points[last + 1]);

        if (closed)
        {
            points.length = last;
        }

        return { points, closed };
    });
});

//  The models. Each is a list of points, as x, y and z, and a list of edges,
//  which are pairs of points. Y is up, and the ground is at zero.
const MODELS = {

    //  An obelisk
    pylon: {
        radius: 18,
        color: 0x9d7bff,
        points: [ [ -13, 0, -13 ], [ 13, 0, -13 ], [ 13, 0, 13 ], [ -13, 0, 13 ], [ -7, 64, -7 ], [ 7, 64, -7 ], [ 7, 64, 7 ], [ -7, 64, 7 ], [ 0, 84, 0 ] ],
        edges: [ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ], [ 3, 0 ], [ 4, 5 ], [ 5, 6 ], [ 6, 7 ], [ 7, 4 ], [ 0, 4 ], [ 1, 5 ], [ 2, 6 ], [ 3, 7 ], [ 4, 8 ], [ 5, 8 ], [ 6, 8 ], [ 7, 8 ] ]
    },

    //  A low bunker
    block: {
        radius: 30,
        color: 0x4895ef,
        points: [ [ -22, 0, -22 ], [ 22, 0, -22 ], [ 22, 0, 22 ], [ -22, 0, 22 ], [ -16, 18, -16 ], [ 16, 18, -16 ], [ 16, 18, 16 ], [ -16, 18, 16 ] ],
        edges: [ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ], [ 3, 0 ], [ 4, 5 ], [ 5, 6 ], [ 6, 7 ], [ 7, 4 ], [ 0, 4 ], [ 1, 5 ], [ 2, 6 ], [ 3, 7 ], [ 4, 6 ], [ 5, 7 ] ]
    },

    //  The tall markers around the edge of the arena
    beacon: {
        radius: 20,
        color: 0x4361ee,
        points: [ [ -16, 0, -16 ], [ 16, 0, -16 ], [ 16, 0, 16 ], [ -16, 0, 16 ], [ 0, 170, 0 ] ],
        edges: [ [ 0, 1 ], [ 1, 2 ], [ 2, 3 ], [ 3, 0 ], [ 0, 4 ], [ 1, 4 ], [ 2, 4 ], [ 3, 4 ] ]
    },

    //  The enemy: a diamond with two fins and an aerial, which hovers
    drone: {
        radius: 24,
        color: 0xff4d9d,
        points: [ [ 18, 0, 0 ], [ -18, 0, 0 ], [ 0, 12, 0 ], [ 0, -12, 0 ], [ 0, 0, 18 ], [ 0, 0, -18 ], [ 0, 25, 0 ], [ 30, -11, 0 ], [ -30, -11, 0 ] ],
        edges: [ [ 0, 4 ], [ 4, 1 ], [ 1, 5 ], [ 5, 0 ], [ 2, 0 ], [ 2, 1 ], [ 2, 4 ], [ 2, 5 ], [ 3, 0 ], [ 3, 1 ], [ 3, 4 ], [ 3, 5 ], [ 2, 6 ], [ 0, 7 ], [ 7, 3 ], [ 1, 8 ], [ 8, 3 ] ]
    }

};

//  The picture on an old monitor: a curved screen, scan lines,
//  colors which don't quite line up, and darker corners.
class ScreenFilter extends Phaser.Filters.Controller
{
    constructor (camera)
    {
        super(camera, 'FilterVectorScreen');

        this.time = 0;
    }
}

const screenShader = `
#pragma phaserTemplate(shaderName)

precision mediump float;

uniform sampler2D uMainSampler;
uniform vec2 resolution;
uniform float time;

varying vec2 outTexCoord;

void main ()
{
    // Bend the picture, as the glass of the screen does.
    vec2 centered = outTexCoord * 2.0 - 1.0;
    vec2 squared = centered * centered;
    vec2 uv = centered * (1.0 + vec2(squared.y * 0.085, squared.x * 0.125)) * 0.5 + 0.5;

    // Nothing is drawn past the edge of the screen.
    vec2 edge = smoothstep(vec2(0.0), vec2(0.006), uv) * smoothstep(vec2(0.0), vec2(0.006), 1.0 - uv);
    float inside = edge.x * edge.y;

    // Red and blue drift apart towards the corners.
    vec2 middle = uv - 0.5;
    float spread = 0.0008 + 0.004 * dot(middle, middle);

    vec3 color = vec3(
        texture2D(uMainSampler, vec2(uv.x + spread, uv.y)).r,
        texture2D(uMainSampler, uv).g,
        texture2D(uMainSampler, vec2(uv.x - spread, uv.y)).b
    );

    float scan = 0.84 + 0.16 * sin(uv.y * resolution.y * 2.0944);
    float roll = 1.0 + 0.035 * sin(uv.y * 7.0 - time * 2.4);
    float flicker = 0.985 + 0.015 * sin(time * 47.0);
    float vignette = 1.0 - dot(middle, middle) * 0.85;

    color *= scan * roll * flicker * vignette * 1.2;

    // The glass is never quite black.
    color += vec3(0.010, 0.012, 0.022);

    gl_FragColor = vec4(color * inside, 1.0);
}
`;

class FilterVectorScreen extends Phaser.Renderer.WebGL.RenderNodes.BaseFilterShader
{
    constructor (manager)
    {
        super('FilterVectorScreen', manager, null, screenShader);
    }

    setupUniforms (controller, drawingContext)
    {
        const programManager = this.programManager;

        programManager.setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
        programManager.setUniform('time', controller.time);
    }
}

class Example extends Phaser.Scene
{
    create ()
    {
        this.addBackdrop();

        //  Everything else is drawn by this one Graphics object.
        this.graphics = this.add.graphics();

        this.addScreenEffect();
        this.addWorld();

        //  Where each point of the model being drawn is, from the camera and on the screen.
        this.viewX = [];
        this.viewY = [];
        this.viewZ = [];
        this.screenX = [];
        this.screenY = [];
        this.order = [];
        this.outline = [];
        this.sorted = [];

        this.byScreenX = (a, b) => (this.screenX[a] - this.screenX[b]) || (this.screenY[a] - this.screenY[b]);
        this.byDistance = (a, b) => b.depth - a.depth;

        this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,DOWN,SPACE,A,D,W,S');
        this.best = 0;
        this.clock = 0;

        this.startGame(true);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            if (this.demo)
            {
                this.startGame(false);
            }
        });
    }

    //  The sky and the ground are drawn once. Each is one rectangle,
    //  filled with a linear gradient of several colors.
    addBackdrop ()
    {
        const backdrop = this.add.graphics();

        backdrop.fillLinearGradientStyle(0, 0, 0, HORIZON, [
            { color: 0x03010f },
            { color: 0x1b0a3a, offset: 0.55 },
            { color: 0x5a189a, offset: 0.9 },
            { color: 0xff5d8f }
        ]);
        backdrop.fillRect(0, 0, WIDTH, HORIZON);

        backdrop.fillLinearGradientStyle(0, HORIZON, 0, HEIGHT, [
            { color: 0x3c096c },
            { color: 0x10002b, offset: 0.25 },
            { color: 0x03010a }
        ]);
        backdrop.fillRect(0, HORIZON, WIDTH, HEIGHT - HORIZON);
    }

    addScreenEffect ()
    {
        if (!this.renderer.gl)
        {
            return;
        }

        if (!this.renderer.renderNodes.hasNode('FilterVectorScreen'))
        {
            this.renderer.renderNodes.addNodeConstructor('FilterVectorScreen', FilterVectorScreen);
        }

        const camera = this.cameras.main;

        //  The bright lines glow. The dark fills are below the threshold, so they don't.
        Phaser.Actions.AddEffectBloom(camera, { threshold: 0.4, blurRadius: 3, blurSteps: 6, blendAmount: 1 });

        this.screen = camera.filters.external.add(new ScreenFilter(camera));
    }

    //  The things which never move: obelisks and bunkers to drive round,
    //  a ring of beacons at the edge of the arena, and the stars.
    addWorld ()
    {
        const random = new Phaser.Math.RandomDataGenerator([ 'neon patrol' ]);

        this.scenery = [];
        this.stars = [];

        for (let i = 0; i < 46; i++)
        {
            const angle = random.realInRange(0, Math.PI * 2);
            const distance = random.realInRange(150, ARENA - 80);
            const x = Math.sin(angle) * distance;
            const z = Math.cos(angle) * distance;

            //  Leave the view clear at the start.
            if (Math.abs(x) < 70 && z > 0 && z < 420)
            {
                continue;
            }

            this.scenery.push({ model: (i % 3 === 0) ? MODELS.block : MODELS.pylon, x, y: 0, z, angle: random.realInRange(0, Math.PI), depth: 0 });
        }

        for (let i = 0; i < 24; i++)
        {
            const angle = i / 24 * Math.PI * 2;

            this.scenery.push({ model: MODELS.beacon, x: Math.sin(angle) * (ARENA + 60), y: 0, z: Math.cos(angle) * (ARENA + 60), angle: angle, depth: 0 });
        }

        for (let i = 0; i < 110; i++)
        {
            this.stars.push({
                bearing: random.realInRange(-Math.PI, Math.PI),
                y: random.realInRange(6, HORIZON - 30),
                size: random.realInRange(0.5, 1.4),
                color: random.pick([ 0xffffff, 0xbde0fe, 0xffc8dd ]),
                alpha: random.realInRange(0.3, 0.95)
            });
        }
    }

    startGame (demo)
    {
        this.demo = demo;
        this.score = 0;
        this.shield = 5;
        this.over = 0;
        this.hurt = 0;
        this.spawnTimer = 0;

        this.x = 0;
        this.z = 0;
        this.yaw = 0;
        this.speed = 0;
        this.reload = 0;
        this.reloadTime = 0.55;
        this.eye = 18;
        this.locked = false;

        this.drones = [];
        this.bolts = [];
        this.shots = [];
        this.fragments = [];

        this.addDrone(-80, 330);
        this.addDrone(140, 470);
        this.addDrone(-250, 640);
    }

    addDrone (x, z)
    {
        const tier = (this.score >= 1500 && Math.random() < 0.4) ? 2 : 1;

        if (x === undefined)
        {
            const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const distance = Phaser.Math.FloatBetween(650, 950);

            x = this.x + Math.sin(angle) * distance;
            z = this.z + Math.cos(angle) * distance;

            const out = Math.hypot(x, z) / (ARENA - 80);

            if (out > 1)
            {
                x /= out;
                z /= out;
            }
        }

        this.drones.push({
            model: MODELS.drone,
            x, y: 26, z, tier,
            vx: 0,
            vz: 0,
            angle: Phaser.Math.FloatBetween(0, 6),
            side: (Math.random() < 0.5) ? -1 : 1,
            hits: tier,
            fire: Phaser.Math.FloatBetween(1.5, 3.5),
            phase: Phaser.Math.FloatBetween(0, 6),
            color: (tier === 2) ? 0xff9f1c : 0xff4d9d,
            depth: 0
        });
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.clock += dt;

        if (this.screen)
        {
            this.screen.time = this.clock % 600;
        }

        if (this.over > 0)
        {
            this.over -= dt;
            this.speed *= 1 - 2 * dt;

            if (this.over <= 0)
            {
                this.startGame(true);
            }
        }
        else
        {
            this.updatePlayer(dt);
        }

        this.updateShots(dt);
        this.updateDrones(dt);
        this.updateBolts(dt);
        this.updateFragments(dt);

        this.hurt = Math.max(0, this.hurt - dt * 2);

        this.draw();
    }

    //  What the player is asking for, or what the demo decides to do.
    readControls ()
    {
        const keys = this.keys;

        if (!this.demo)
        {
            return {
                turn: ((keys.RIGHT.isDown || keys.D.isDown) ? 1 : 0) - ((keys.LEFT.isDown || keys.A.isDown) ? 1 : 0),
                drive: ((keys.UP.isDown || keys.W.isDown) ? 1 : 0) - ((keys.DOWN.isDown || keys.S.isDown) ? 1 : 0),
                fire: keys.SPACE.isDown
            };
        }

        let target = null;
        let nearest = Infinity;

        this.drones.forEach(drone =>
        {
            const distance = Math.hypot(drone.x - this.x, drone.z - this.z);

            if (distance < nearest)
            {
                nearest = distance;
                target = drone;
            }
        });

        if (!target)
        {
            return { turn: 0.3, drive: 1, fire: false };
        }

        const off = Phaser.Math.Angle.Wrap(Math.atan2(target.x - this.x, target.z - this.z) - this.yaw);

        return {
            turn: Phaser.Math.Clamp(off * 3, -1, 1),
            drive: (nearest > 420 && Math.abs(off) < 0.6) ? 1 : ((nearest < 200) ? -1 : 0),
            fire: (Math.abs(off) < 0.03 + 10 / nearest)
        };
    }

    updatePlayer (dt)
    {
        const controls = this.readControls();
        const goal = (controls.drive > 0) ? 150 : ((controls.drive < 0) ? -85 : 0);

        this.yaw = Phaser.Math.Angle.Wrap(this.yaw + controls.turn * 1.7 * dt);
        this.speed += (goal - this.speed) * Math.min(1, 3 * dt);
        this.x += Math.sin(this.yaw) * this.speed * dt;
        this.z += Math.cos(this.yaw) * this.speed * dt;
        this.reload -= dt;

        //  It can't drive through the scenery, or out of the arena.
        this.scenery.forEach(item =>
        {
            const dx = this.x - item.x;
            const dz = this.z - item.z;
            const distance = Math.hypot(dx, dz);
            const reach = item.model.radius + 10;

            if (distance < reach && distance > 0)
            {
                this.x = item.x + dx / distance * reach;
                this.z = item.z + dz / distance * reach;
            }
        });

        const out = Math.hypot(this.x, this.z) / ARENA;

        if (out > 1)
        {
            this.x /= out;
            this.z /= out;
        }

        //  It bobs as it hovers, and more as it moves.
        this.eye = 18 + Math.sin(this.clock * 2.2) * 0.5 + Math.sin(this.clock * 9) * 0.5 * Math.abs(this.speed) / 150;

        if (controls.fire && this.reload <= 0)
        {
            const sin = Math.sin(this.yaw);
            const cos = Math.cos(this.yaw);

            this.reloadTime = (this.demo) ? 0.9 : 0.55;
            this.reload = this.reloadTime;

            this.shots.push({ x: this.x + sin * 10, z: this.z + cos * 10, vx: sin * 720, vz: cos * 720, life: 1.5, depth: 0 });
        }
    }

    hitScenery (x, z)
    {
        for (let i = 0; i < this.scenery.length; i++)
        {
            const item = this.scenery[i];

            if (Math.hypot(x - item.x, z - item.z) < item.model.radius)
            {
                return true;
            }
        }

        return false;
    }

    updateShots (dt)
    {
        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const shot = this.shots[i];

            shot.x += shot.vx * dt;
            shot.z += shot.vz * dt;
            shot.life -= dt;

            let hit = (shot.life <= 0);

            for (let j = this.drones.length - 1; !hit && j >= 0; j--)
            {
                const drone = this.drones[j];

                if (Math.hypot(shot.x - drone.x, shot.z - drone.z) < 26)
                {
                    hit = true;
                    drone.hits--;

                    this.sparks(shot.x, drone.y, shot.z, 0xffffff, 6);

                    if (drone.hits === 0)
                    {
                        this.explode(drone);
                        this.drones.splice(j, 1);
                        this.score += drone.tier * 100;
                    }
                }
            }

            if (!hit && this.hitScenery(shot.x, shot.z))
            {
                hit = true;

                this.sparks(shot.x, 10, shot.z, 0x4cc9f0, 6);
            }

            if (hit)
            {
                this.shots.splice(i, 1);
            }
        }
    }

    updateDrones (dt)
    {
        const wanted = Math.min(3 + Math.floor(this.score / 800), 6);

        if (this.drones.length < wanted && this.over <= 0)
        {
            this.spawnTimer += dt;

            if (this.spawnTimer > 1.5)
            {
                this.spawnTimer = 0;
                this.addDrone();
            }
        }

        this.drones.forEach(drone =>
        {
            const dx = this.x - drone.x;
            const dz = this.z - drone.z;
            const distance = Math.hypot(dx, dz) || 1;
            const towardX = dx / distance;
            const towardZ = dz / distance;

            //  Close in to a little way off, and then circle.
            const close = Phaser.Math.Clamp((distance - 320) * 0.8, -60, 90 + drone.tier * 30);
            const circle = 55 * drone.side;
            const goalX = towardX * close - towardZ * circle;
            const goalZ = towardZ * close + towardX * circle;

            drone.vx += (goalX - drone.vx) * Math.min(1, 2 * dt);
            drone.vz += (goalZ - drone.vz) * Math.min(1, 2 * dt);
            drone.x += drone.vx * dt;
            drone.z += drone.vz * dt;
            drone.y = 26 + Math.sin(this.clock * 2 + drone.phase) * 5;
            drone.angle += dt * 1.6;
            drone.fire -= dt;

            if (Math.random() < dt * 0.15)
            {
                drone.side = -drone.side;
            }

            if (drone.fire <= 0 && distance < 750 && this.over <= 0)
            {
                drone.fire = Phaser.Math.FloatBetween(2.4, 4.4) / drone.tier;

                this.bolts.push({ x: drone.x, y: drone.y - 8, z: drone.z, vx: towardX * 250, vz: towardZ * 250, life: 4, depth: 0 });
            }
        });
    }

    updateBolts (dt)
    {
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const bolt = this.bolts[i];

            bolt.x += bolt.vx * dt;
            bolt.z += bolt.vz * dt;
            bolt.life -= dt;

            let hit = (bolt.life <= 0);

            if (!hit && Math.hypot(bolt.x - this.x, bolt.z - this.z) < 13)
            {
                hit = true;

                this.damage();
            }

            if (!hit && this.hitScenery(bolt.x, bolt.z))
            {
                hit = true;

                this.sparks(bolt.x, bolt.y, bolt.z, 0xffbe0b, 5);
            }

            if (hit)
            {
                this.bolts.splice(i, 1);
            }
        }
    }

    damage ()
    {
        if (this.over > 0)
        {
            return;
        }

        this.hurt = 1;
        this.cameras.main.shake(220, (this.demo) ? 0.004 : 0.012);

        if (!this.demo)
        {
            this.shield--;

            if (this.shield === 0)
            {
                this.best = Math.max(this.best, this.score);
                this.over = 4.5;
            }
        }
    }

    //  A drone which is hit comes apart: each of its edges flies off on its own.
    explode (drone)
    {
        const model = drone.model;
        const cos = Math.cos(drone.angle);
        const sin = Math.sin(drone.angle);

        model.edges.forEach(edge =>
        {
            const a = model.points[edge[0]];
            const b = model.points[edge[1]];
            const push = Phaser.Math.FloatBetween(40, 130);
            const middleX = (a[0] + b[0]) / 2 * cos + (a[2] + b[2]) / 2 * sin;
            const middleZ = (a[2] + b[2]) / 2 * cos - (a[0] + b[0]) / 2 * sin;
            const length = Math.hypot(middleX, middleZ) || 1;

            this.fragments.push({
                ax: drone.x + a[0] * cos + a[2] * sin, ay: drone.y + a[1], az: drone.z - a[0] * sin + a[2] * cos,
                bx: drone.x + b[0] * cos + b[2] * sin, by: drone.y + b[1], bz: drone.z - b[0] * sin + b[2] * cos,
                vx: middleX / length * push + drone.vx,
                vy: Phaser.Math.FloatBetween(20, 110),
                vz: middleZ / length * push + drone.vz,
                life: Phaser.Math.FloatBetween(0.8, 1.4),
                color: drone.color
            });
        });

        this.sparks(drone.x, drone.y, drone.z, 0xffffff, 10);
    }

    sparks (x, y, z, color, count)
    {
        for (let i = 0; i < count; i++)
        {
            const vx = Phaser.Math.FloatBetween(-90, 90);
            const vy = Phaser.Math.FloatBetween(0, 120);
            const vz = Phaser.Math.FloatBetween(-90, 90);

            this.fragments.push({
                ax: x, ay: y, az: z,
                bx: x + vx * 0.05, by: y + vy * 0.05, bz: z + vz * 0.05,
                vx, vy, vz, color,
                life: Phaser.Math.FloatBetween(0.3, 0.7)
            });
        }
    }

    updateFragments (dt)
    {
        for (let i = this.fragments.length - 1; i >= 0; i--)
        {
            const fragment = this.fragments[i];

            fragment.vy -= 160 * dt;
            fragment.ax += fragment.vx * dt;
            fragment.bx += fragment.vx * dt;
            fragment.ay = Math.max(0, fragment.ay + fragment.vy * dt);
            fragment.by = Math.max(0, fragment.by + fragment.vy * dt);
            fragment.az += fragment.vz * dt;
            fragment.bz += fragment.vz * dt;
            fragment.life -= dt;

            if (fragment.life <= 0)
            {
                this.fragments.splice(i, 1);
            }
        }
    }

    draw ()
    {
        const g = this.graphics;

        this.cos = Math.cos(this.yaw);
        this.sin = Math.sin(this.yaw);

        g.clear();

        this.drawSky(g);
        this.drawGrid(g);
        this.drawWorld(g);
        this.drawDashboard(g);
    }

    //  Where something in the sky is across the screen, from its bearing.
    //  Returns nothing if it is behind the tank.
    skyX (bearing)
    {
        const off = Phaser.Math.Angle.Wrap(bearing - this.yaw);

        if (Math.abs(off) < 1.2)
        {
            return CENTER + Math.tan(off) * FOCAL;
        }
    }

    drawSky (g)
    {
        this.stars.forEach(star =>
        {
            const x = this.skyX(star.bearing);

            if (x > 0 && x < WIDTH)
            {
                g.fillStyle(star.color, star.alpha);
                g.fillCircle(x, star.y, star.size);
            }
        });

        //  A moon
        let x = this.skyX(0.75);

        if (x > -40 && x < WIDTH + 40)
        {
            g.fillRadialGradientStyle(x - 6, 84, 2, 30, [ 0xffffff, { color: 0x90e0ef, offset: 0.4 }, 0x023e8a ]);
            g.fillCircle(x, 90, 17);
        }

        //  A planet with a ring. The ring is an arc, squashed by scaleCanvas.
        //  The far half is drawn before the planet, and the near half after it.
        x = this.skyX(-0.52);

        if (x > -160 && x < WIDTH + 160)
        {
            this.drawRing(g, x, 118, Math.PI, Math.PI * 2);

            g.fillRadialGradientStyle(x - 22, 94, 6, 96, [
                { color: 0xffe5b4 },
                { color: 0xff7e5f, offset: 0.3 },
                { color: 0xb5179e, offset: 0.65 },
                { color: 0x240046 }
            ]);
            g.fillCircle(x, 118, 60);

            this.drawRing(g, x, 118, 0, Math.PI);
        }

        g.lineStyle(2, 0xffb3c6, 0.9);
        g.lineBetween(0, HORIZON, WIDTH, HORIZON);
    }

    drawRing (g, x, y, start, end)
    {
        g.save();
        g.translateCanvas(x, y);
        g.rotateCanvas(-0.3);
        g.scaleCanvas(1, 0.24);

        g.lineStyle(9, 0xffc8dd, 0.85);
        g.beginPath();
        g.arc(0, 0, 100, start, end);
        g.strokePath();

        g.lineStyle(3, 0xffffff, 0.5);
        g.beginPath();
        g.arc(0, 0, 114, start, end);
        g.strokePath();

        g.restore();
    }

    //  Draws a line between two points which are given from the camera:
    //  x is to the right, y is up and z is ahead. The part of the line
    //  which is behind the camera is cut off.
    viewLine (g, ax, ay, az, bx, by, bz)
    {
        if (az < NEAR && bz < NEAR)
        {
            return;
        }

        if (az < NEAR)
        {
            const t = (NEAR - az) / (bz - az);

            ax += (bx - ax) * t;
            ay += (by - ay) * t;
            az = NEAR;
        }
        else if (bz < NEAR)
        {
            const t = (NEAR - bz) / (az - bz);

            bx += (ax - bx) * t;
            by += (ay - by) * t;
            bz = NEAR;
        }

        g.lineBetween(
            CENTER + FOCAL * ax / az, HORIZON - FOCAL * ay / az,
            CENTER + FOCAL * bx / bz, HORIZON - FOCAL * by / bz
        );
    }

    //  Draws a line between two points in the world, which fades with distance.
    worldLine (g, ax, ay, az, bx, by, bz, color, width, alpha)
    {
        const cos = this.cos;
        const sin = this.sin;
        const eye = this.eye;

        ax -= this.x;
        az -= this.z;
        bx -= this.x;
        bz -= this.z;

        const viewAZ = ax * sin + az * cos;
        const viewBZ = bx * sin + bz * cos;
        const fade = 1 - (viewAZ + viewBZ) / 2 / FOG;

        if (fade <= 0.02 || (viewAZ < NEAR && viewBZ < NEAR))
        {
            return;
        }

        g.lineStyle(width, color, alpha * Math.min(1, fade * 1.2));

        this.viewLine(g, ax * cos - az * sin, ay - eye, viewAZ, bx * cos - bz * sin, by - eye, viewBZ);
    }

    //  The ground is a grid of lines, 60 apart. Each line is drawn as
    //  short pieces, so that it can fade as it gets further away.
    drawGrid (g)
    {
        const size = 60;
        const reach = 16;
        const startX = Math.floor(this.x / size) * size;
        const startZ = Math.floor(this.z / size) * size;

        for (let i = -reach; i <= reach; i++)
        {
            for (let j = -reach; j < reach; j += 2)
            {
                const a = startX + i * size;
                const b = startZ + j * size;
                const c = startZ + i * size;
                const d = startX + j * size;

                this.worldLine(g, a, 0, b, a, 0, b + size * 2, 0xc77dff, 1.5, 0.8);
                this.worldLine(g, d, 0, c, d + size * 2, 0, c, 0xc77dff, 1.5, 0.8);
            }
        }
    }

    drawWorld (g)
    {
        const cos = this.cos;
        const sin = this.sin;
        const sorted = this.sorted;

        sorted.length = 0;

        //  Find how far ahead everything is, and leave out what can't be seen.
        const consider = item =>
        {
            const dx = item.x - this.x;
            const dz = item.z - this.z;
            const ahead = dx * sin + dz * cos;
            const across = dx * cos - dz * sin;

            if (ahead > -40 && ahead < FOG && Math.abs(across) < ahead * 0.85 + 90)
            {
                item.depth = ahead;

                sorted.push(item);
            }
        };

        this.scenery.forEach(consider);
        this.drones.forEach(consider);
        this.bolts.forEach(consider);
        this.shots.forEach(consider);

        //  Draw the furthest first, so that nearer things cover it.
        sorted.sort(this.byDistance);

        this.locked = false;

        sorted.forEach(item =>
        {
            if (item.model)
            {
                this.drawModel(g, item);

                if (item.model === MODELS.drone && Math.abs(Math.atan2(item.x - this.x, item.z - this.z) - this.yaw) < 0.03 + 16 / item.depth)
                {
                    this.locked = true;
                }
            }
            else if (item.y === undefined)
            {
                //  A shot from the tank
                this.worldLine(g, item.x, 13, item.z, item.x - item.vx * 0.04, 13, item.z - item.vz * 0.04, 0xffffff, 3, 1);
            }
            else
            {
                //  A bolt from a drone: three lines which cross, turning
                const turn = this.clock * 9;
                const dx = Math.cos(turn) * 5;
                const dz = Math.sin(turn) * 5;

                this.worldLine(g, item.x - dx, item.y, item.z - dz, item.x + dx, item.y, item.z + dz, 0xffbe0b, 2.5, 1);
                this.worldLine(g, item.x + dz, item.y, item.z - dx, item.x - dz, item.y, item.z + dx, 0xffbe0b, 2.5, 1);
                this.worldLine(g, item.x, item.y - 5, item.z, item.x, item.y + 5, item.z, 0xffffff, 2.5, 1);
            }
        });

        this.fragments.forEach(fragment =>
        {
            this.worldLine(g, fragment.ax, fragment.ay, fragment.az, fragment.bx, fragment.by, fragment.bz, fragment.color, 2, Math.min(1, fragment.life * 2));
        });
    }

    drawModel (g, item)
    {
        const model = item.model;
        const points = model.points;
        const count = points.length;
        const viewX = this.viewX;
        const viewY = this.viewY;
        const viewZ = this.viewZ;
        const cos = this.cos;
        const sin = this.sin;
        const turnCos = Math.cos(item.angle);
        const turnSin = Math.sin(item.angle);

        let nearest = Infinity;

        for (let i = 0; i < count; i++)
        {
            const point = points[i];

            //  Turn the point with the model, put it in the world, and then see it from the camera.
            const x = item.x + point[0] * turnCos + point[2] * turnSin - this.x;
            const z = item.z - point[0] * turnSin + point[2] * turnCos - this.z;

            viewX[i] = x * cos - z * sin;
            viewY[i] = item.y + point[1] - this.eye;
            viewZ[i] = x * sin + z * cos;

            nearest = Math.min(nearest, viewZ[i]);
        }

        const fade = Phaser.Math.Clamp(1.2 - item.depth / FOG * 1.2, 0, 1);

        if (fade <= 0.02)
        {
            return;
        }

        if (nearest > NEAR)
        {
            //  Fill the outline of the model with the dark of the night,
            //  so that it hides the grid and whatever else is behind it.
            const screenX = this.screenX;
            const screenY = this.screenY;

            for (let i = 0; i < count; i++)
            {
                screenX[i] = CENTER + FOCAL * viewX[i] / viewZ[i];
                screenY[i] = HORIZON - FOCAL * viewY[i] / viewZ[i];
            }

            const outline = this.outline;
            const size = this.findOutline(count);

            g.fillStyle(0x0b0320, 0.94);
            g.beginPath();
            g.moveTo(screenX[outline[0]], screenY[outline[0]]);

            for (let i = 1; i < size; i++)
            {
                g.lineTo(screenX[outline[i]], screenY[outline[i]]);
            }

            g.closePath();
            g.fillPath();
        }

        g.lineStyle((item.depth < 260) ? 2.5 : ((item.depth < 600) ? 2 : 1.5), item.color || model.color, fade);

        model.edges.forEach(edge =>
        {
            const a = edge[0];
            const b = edge[1];

            this.viewLine(g, viewX[a], viewY[a], viewZ[a], viewX[b], viewY[b], viewZ[b]);
        });
    }

    //  Finds the points on the outside of a model, as it is seen on the
    //  screen, in order around it. Returns how many there are.
    findOutline (count)
    {
        const screenX = this.screenX;
        const screenY = this.screenY;
        const order = this.order;
        const outline = this.outline;

        const turn = (a, b, c) => (screenX[b] - screenX[a]) * (screenY[c] - screenY[a]) - (screenY[b] - screenY[a]) * (screenX[c] - screenX[a]);

        order.length = count;

        for (let i = 0; i < count; i++)
        {
            order[i] = i;
        }

        order.sort(this.byScreenX);

        let size = 0;

        for (let i = 0; i < count; i++)
        {
            while (size >= 2 && turn(outline[size - 2], outline[size - 1], order[i]) <= 0)
            {
                size--;
            }

            outline[size++] = order[i];
        }

        for (let i = count - 2, start = size + 1; i >= 0; i--)
        {
            while (size >= start && turn(outline[size - 2], outline[size - 1], order[i]) <= 0)
            {
                size--;
            }

            outline[size++] = order[i];
        }

        return size - 1;
    }

    drawDashboard (g)
    {
        const sightY = HORIZON + 6;
        const sightColor = (this.locked) ? 0xff4d6d : 0xcaf0f8;

        //  The sight: four corners, and a ring of arcs when a drone is in it.
        g.lineStyle(2, sightColor, 0.95);

        for (let i = 0; i < 4; i++)
        {
            const x = (i % 2) ? 1 : -1;
            const y = (i < 2) ? 1 : -1;

            g.beginPath();
            g.moveTo(CENTER + x * 26, sightY + y * 10);
            g.lineTo(CENTER + x * 26, sightY + y * 20);
            g.lineTo(CENTER + x * 14, sightY + y * 20);
            g.strokePath();
        }

        g.fillStyle(sightColor);
        g.fillCircle(CENTER, sightY, 1.75);

        if (this.locked)
        {
            for (let i = 0; i < 4; i++)
            {
                const start = this.clock * 4 + i * Math.PI / 2;

                g.beginPath();
                g.arc(CENTER, sightY, 38, start, start + 0.9);
                g.strokePath();
            }
        }

        //  The compass: a strip of marks which slides as the tank turns.
        g.lineStyle(1.5, 0x9d7bff, 0.9);
        g.lineBetween(CENTER - 160, 44, CENTER + 160, 44);

        for (let i = 0; i < 24; i++)
        {
            const off = Phaser.Math.Angle.Wrap(i / 24 * Math.PI * 2 - this.yaw);
            const x = CENTER + off / (Math.PI / 3) * 160;

            if (Math.abs(off) < Math.PI / 3)
            {
                g.lineStyle(1.5, 0x9d7bff, 0.9);
                g.lineBetween(x, 44, x, (i % 6 === 0) ? 30 : 38);

                if (i % 6 === 0)
                {
                    this.drawText(g, 'NESW'[i / 6], x, 7, 9, 0xcaf0f8, 1, 0.5);
                }
            }
        }

        this.drones.forEach(drone =>
        {
            const off = Phaser.Math.Angle.Wrap(Math.atan2(drone.x - this.x, drone.z - this.z) - this.yaw);

            if (Math.abs(off) < Math.PI / 3)
            {
                const x = CENTER + off / (Math.PI / 3) * 160;

                g.fillStyle(drone.color);
                g.fillTriangle(x - 5, 56, x + 5, 56, x, 48);
            }
        });

        g.fillStyle(0xcaf0f8);
        g.fillTriangle(CENTER - 4, 21, CENTER + 4, 21, CENTER, 28);

        //  The dashboard
        g.fillLinearGradientStyle(0, 488, 0, HEIGHT, [ 0x240046, { color: 0x10002b, offset: 0.3 }, 0x03010a ]);
        g.beginPath();
        g.moveTo(0, HEIGHT);
        g.lineTo(0, 512);
        g.lineTo(120, 488);
        g.lineTo(680, 488);
        g.lineTo(WIDTH, 512);
        g.lineTo(WIDTH, HEIGHT);
        g.closePath();
        g.fillPath();

        g.lineStyle(2.5, 0x4cc9f0);
        g.beginPath();
        g.moveTo(0, 512);
        g.lineTo(120, 488);
        g.lineTo(680, 488);
        g.lineTo(WIDTH, 512);
        g.strokePath();

        this.drawScanner(g, CENTER, 546, 42);

        //  The gauges are arcs. An arc is one quad, whatever its length or width.
        this.drawGauge(g, 180, 548, this.shield / 5, 0x4cc9f0, 'SHIELD');
        this.drawGauge(g, 620, 548, 1 - Math.max(0, this.reload) / this.reloadTime, 0xffbe0b, 'CANNON');

        this.drawText(g, String(this.score).padStart(6, '0'), 30, 26, 18, 0xcaf0f8);
        this.drawText(g, 'DRONES ' + this.drones.length, WIDTH - 30, 26, 12, 0xff4d9d, 1, 1);

        if (this.hurt > 0)
        {
            g.lineStyle(14, 0xff4d6d, this.hurt * 0.8);
            g.strokeRect(7, 7, WIDTH - 14, HEIGHT - 14);
        }

        if (this.demo)
        {
            this.drawText(g, 'NEON PATROL', CENTER, 388, 34, 0xff4d9d, 1, 0.5);

            if (this.clock % 1.2 < 0.9)
            {
                this.drawText(g, 'PRESS SPACE TO PLAY', CENTER, 440, 13, 0xcaf0f8, 1, 0.5);
            }

            this.drawText(g, 'ARROWS TURN AND DRIVE - SPACE FIRES', CENTER, 466, 8, 0xc77dff, 1, 0.5);

            if (this.best > 0)
            {
                this.drawText(g, 'BEST ' + this.best, CENTER, 90, 12, 0xffbe0b, 1, 0.5);
            }
        }
        else if (this.over > 0)
        {
            this.drawText(g, 'GAME OVER', CENTER, 200, 40, 0xff4d6d, 1, 0.5);
        }
    }

    //  The scanner shows what is around the tank, which is in the middle and faces up.
    drawScanner (g, x, y, radius)
    {
        const cos = this.cos;
        const sin = this.sin;
        const range = 1000;
        const sweep = this.clock * 2.5;

        g.fillRadialGradientStyle(x, y, 0, radius, [ { color: 0x3a0ca3, alpha: 0.9 }, { color: 0x10002b } ]);
        g.fillCircle(x, y, radius);

        g.lineStyle(1, 0x4cc9f0, 0.35);
        g.strokeCircle(x, y, radius / 2);
        g.lineBetween(x, y, x - radius * 0.64, y - radius * 0.77);
        g.lineBetween(x, y, x + radius * 0.64, y - radius * 0.77);

        g.lineStyle(1.5, 0x4cc9f0, 0.8);
        g.lineBetween(x, y, x + Math.cos(sweep) * radius, y + Math.sin(sweep) * radius);

        const blip = (item, color, size) =>
        {
            const dx = item.x - this.x;
            const dz = item.z - this.z;
            const across = (dx * cos - dz * sin) / range * radius;
            const ahead = (dx * sin + dz * cos) / range * radius;

            if (across * across + ahead * ahead < (radius - 3) * (radius - 3))
            {
                g.fillStyle(color);
                g.fillCircle(x + across, y - ahead, size);
            }
        };

        this.scenery.forEach(item => blip(item, 0x7b5cd6, 1));
        this.bolts.forEach(item => blip(item, 0xffbe0b, 1.5));
        this.drones.forEach(item => blip(item, item.color, 3));

        g.lineStyle(2, 0x4cc9f0);
        g.strokeCircle(x, y, radius);
    }

    drawGauge (g, x, y, amount, color, label)
    {
        const start = Math.PI * 0.75;
        const sweep = Math.PI * 1.5;

        g.lineStyle(7, 0x3a0ca3, 0.8);
        g.beginPath();
        g.arc(x, y, 27, start, start + sweep);
        g.strokePath();

        if (amount > 0.01)
        {
            g.lineStyle(7, color);
            g.beginPath();
            g.arc(x, y, 27, start, start + sweep * Math.min(1, amount));
            g.strokePath();
        }

        this.drawText(g, label, x, y + 30, 7, color, 1, 0.5);
    }

    //  Draws text with the font of lines. `align` is 0 for left, 0.5 for the middle and 1 for right.
    drawText (g, text, x, y, height, color, alpha = 1, align = 0)
    {
        const scale = height / 6;
        const advance = scale * 6;

        x -= (text.length * advance - scale * 2) * align;

        g.lineStyle(Math.max(1.5, height / 10), color, alpha);

        for (const letter of text)
        {
            const strokes = FONT[letter];

            if (strokes)
            {
                strokes.forEach(stroke =>
                {
                    const points = stroke.points;

                    g.beginPath();
                    g.moveTo(x + points[0] * scale, y + points[1] * scale);

                    for (let i = 2; i < points.length; i += 2)
                    {
                        g.lineTo(x + points[i] * scale, y + points[i + 1] * scale);
                    }

                    if (stroke.closed)
                    {
                        g.closePath();
                    }

                    g.strokePath();
                });
            }

            x += advance;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: '#03010a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
