//  Shard Drift: a vector arcade game drawn with a single Graphics object,
//  which is cleared and drawn again every frame.
//
//  Every line is a stroked path, drawn with signed distance fields, so the
//  corners are sharp and the lines stay smooth at any angle. The crystals and
//  the flame of the ship are filled with gradients, and the shield is an arc.
//  The Camera has a bloom effect and a custom filter, for the look of an old
//  vector monitor.
//
//  It plays itself until you press Space.
//  Left and Right turn, Up is thrust, Space fires.

const WIDTH = 800;
const HEIGHT = 600;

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

const CRYSTAL_RADIUS = [ 0, 13, 25, 44 ];
const CRYSTAL_COLOR = [ 0, 0xffbe0b, 0xff4d9d, 0x9d7bff ];
const CRYSTAL_SCORE = [ 0, 100, 50, 20 ];

class Example extends Phaser.Scene
{
    create ()
    {
        this.addBackdrop();

        //  Everything which moves is drawn by this one Graphics object.
        //  A miter limit of 4 keeps the sharpest points from growing too long.
        this.graphics = this.add.graphics({ miterLimit: 4 });

        this.addScreenEffect();

        this.keys = this.input.keyboard.addKeys('LEFT,RIGHT,UP,SPACE,A,D,W');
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

    //  A sky which is drawn once: two clouds of color, which are
    //  radial gradients that fade to nothing, and some stars.
    addBackdrop ()
    {
        const backdrop = this.add.graphics();
        const random = new Phaser.Math.RandomDataGenerator([ 'shard drift' ]);

        backdrop.fillRadialGradientStyle(610, 170, 0, 430, [
            { color: 0x5a189a, alpha: 0.42 },
            { color: 0x3a0ca3, alpha: 0.16, offset: 0.5 },
            { color: 0x3a0ca3, alpha: 0 }
        ]);
        backdrop.fillRect(0, 0, WIDTH, HEIGHT);

        backdrop.fillRadialGradientStyle(140, 500, 0, 360, [
            { color: 0x006d77, alpha: 0.36 },
            { color: 0x023e8a, alpha: 0.12, offset: 0.55 },
            { color: 0x023e8a, alpha: 0 }
        ]);
        backdrop.fillRect(0, 0, WIDTH, HEIGHT);

        for (let i = 0; i < 150; i++)
        {
            backdrop.fillStyle(random.pick([ 0xffffff, 0xbde0fe, 0xffc8dd ]), random.realInRange(0.25, 0.9));
            backdrop.fillCircle(random.between(0, WIDTH), random.between(0, HEIGHT), random.realInRange(0.5, 1.3));
        }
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
        Phaser.Actions.AddEffectBloom(camera, { threshold: 0.35, blurRadius: 3, blurSteps: 6, blendAmount: 1.1 });

        this.screen = camera.filters.external.add(new ScreenFilter(camera));
    }

    startGame (demo)
    {
        this.demo = demo;
        this.score = 0;
        this.lives = 3;
        this.wave = 0;
        this.over = 0;
        this.waveTimer = 0;
        this.hunterTimer = 14;

        this.crystals = [];
        this.shots = [];
        this.sparks = [];
        this.rings = [];
        this.hunter = null;

        this.ship = { x: WIDTH / 2, y: HEIGHT / 2, vx: 0, vy: 0, angle: -Math.PI / 2, alive: true, wait: 0, shield: 2.5, reload: 0, thrust: false };

        this.nextWave();
    }

    nextWave ()
    {
        this.wave++;

        const count = Math.min(7 + this.wave, 12);

        for (let i = 0; i < count; i++)
        {
            let x;
            let y;

            do
            {
                x = Phaser.Math.Between(0, WIDTH);
                y = Phaser.Math.Between(0, HEIGHT);
            }
            while (Phaser.Math.Distance.Between(x, y, this.ship.x, this.ship.y) < 190);

            this.addCrystal(x, y, (i % 3 === 2) ? 2 : 3);
        }
    }

    //  A crystal is a polygon which is longer than it is wide, with
    //  a point inside it which the lines of its facets run to.
    addCrystal (x, y, size)
    {
        const radius = CRYSTAL_RADIUS[size];
        const sides = Phaser.Math.Between(6, 8);
        const squash = Phaser.Math.FloatBetween(0.62, 0.85);
        const points = [];

        for (let i = 0; i < sides; i++)
        {
            const angle = (i + Phaser.Math.FloatBetween(-0.25, 0.25)) / sides * Math.PI * 2;
            const reach = radius * Phaser.Math.FloatBetween(0.82, 1.08);

            points.push(Math.cos(angle) * reach, Math.sin(angle) * reach * squash);
        }

        const direction = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const speed = Phaser.Math.FloatBetween(26, 52) * (4.4 - size) * 0.62;

        this.crystals.push({
            x, y, size, radius, points,
            vx: Math.cos(direction) * speed,
            vy: Math.sin(direction) * speed,
            angle: direction,
            spin: Phaser.Math.FloatBetween(-0.9, 0.9),
            facetX: Phaser.Math.FloatBetween(-0.3, 0.3) * radius,
            facetY: Phaser.Math.FloatBetween(-0.2, 0.2) * radius,
            color: CRYSTAL_COLOR[size]
        });
    }

    //  The lines of something which broke up, each flying off on its own.
    burst (x, y, color, count, speed)
    {
        for (let i = 0; i < count; i++)
        {
            const direction = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const pace = Phaser.Math.FloatBetween(0.3, 1) * speed;

            this.sparks.push({
                x, y, color,
                vx: Math.cos(direction) * pace,
                vy: Math.sin(direction) * pace,
                angle: Phaser.Math.FloatBetween(0, Math.PI),
                spin: Phaser.Math.FloatBetween(-7, 7),
                length: Phaser.Math.FloatBetween(4, 11),
                life: Phaser.Math.FloatBetween(0.5, 1.1)
            });
        }

        this.rings.push({ x, y, color, radius: 4, speed: speed * 0.9, life: 0.5 });
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.clock += dt;

        if (this.screen)
        {
            this.screen.time = this.clock % 600;
        }

        this.updateShip(dt);
        this.updateShots(dt);
        this.updateCrystals(dt);
        this.updateHunter(dt);
        this.updateEffects(dt);

        if (this.over > 0)
        {
            this.over -= dt;

            if (this.over <= 0)
            {
                this.startGame(true);
            }
        }
        else if (this.crystals.length === 0)
        {
            this.waveTimer += dt;

            if (this.waveTimer > 1.5)
            {
                this.waveTimer = 0;
                this.nextWave();
            }
        }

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
                thrust: keys.UP.isDown || keys.W.isDown,
                fire: keys.SPACE.isDown
            };
        }

        const ship = this.ship;
        let target = this.hunter;
        let nearest = (target) ? Phaser.Math.Distance.Between(ship.x, ship.y, target.x, target.y) - 60 : Infinity;

        this.crystals.forEach(crystal =>
        {
            const distance = Phaser.Math.Distance.Between(ship.x, ship.y, crystal.x, crystal.y) - crystal.radius;

            if (distance < nearest)
            {
                nearest = distance;
                target = crystal;
            }
        });

        if (!target)
        {
            return { turn: 0, thrust: false, fire: false };
        }

        //  Aim at where the target will be when the shot gets there.
        const lead = nearest / 560;
        const aim = Math.atan2(target.y + target.vy * lead - ship.y, target.x + target.vx * lead - ship.x);
        const off = Phaser.Math.Angle.Wrap(aim - ship.angle);
        const speed = Math.hypot(ship.vx, ship.vy);

        return {
            turn: Phaser.Math.Clamp(off * 5, -1, 1),
            thrust: (nearest > 260 && Math.abs(off) < 0.4 && speed < 130),
            fire: (Math.abs(off) < 0.1 && nearest < 480)
        };
    }

    updateShip (dt)
    {
        const ship = this.ship;

        if (!ship.alive)
        {
            ship.wait -= dt;

            if (ship.wait <= 0 && this.over <= 0)
            {
                Object.assign(ship, { x: WIDTH / 2, y: HEIGHT / 2, vx: 0, vy: 0, angle: -Math.PI / 2, alive: true, shield: 2.5 });
            }

            return;
        }

        const controls = this.readControls();

        ship.angle += controls.turn * 3.8 * dt;
        ship.thrust = controls.thrust;
        ship.shield -= dt;
        ship.reload -= dt;

        if (controls.thrust)
        {
            ship.vx += Math.cos(ship.angle) * 230 * dt;
            ship.vy += Math.sin(ship.angle) * 230 * dt;
        }

        const drag = 1 - 0.4 * dt;

        ship.vx *= drag;
        ship.vy *= drag;
        ship.x = Phaser.Math.Wrap(ship.x + ship.vx * dt, -16, WIDTH + 16);
        ship.y = Phaser.Math.Wrap(ship.y + ship.vy * dt, -16, HEIGHT + 16);

        if (controls.fire && ship.reload <= 0 && this.shots.length < 7)
        {
            const cos = Math.cos(ship.angle);
            const sin = Math.sin(ship.angle);

            ship.reload = (this.demo) ? 0.75 : 0.17;

            this.shots.push({ x: ship.x + cos * 18, y: ship.y + sin * 18, vx: cos * 560 + ship.vx, vy: sin * 560 + ship.vy, life: 0.9 });
        }
    }

    loseShip ()
    {
        const ship = this.ship;

        this.burst(ship.x, ship.y, 0x4cc9f0, 16, 190);
        this.burst(ship.x, ship.y, 0xffffff, 8, 110);
        this.cameras.main.shake(260, 0.012);

        ship.alive = false;
        ship.wait = 1.6;

        if (!this.demo)
        {
            this.lives--;

            if (this.lives === 0)
            {
                this.best = Math.max(this.best, this.score);
                this.over = 4;
            }
        }
    }

    updateShots (dt)
    {
        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const shot = this.shots[i];

            shot.x = Phaser.Math.Wrap(shot.x + shot.vx * dt, 0, WIDTH);
            shot.y = Phaser.Math.Wrap(shot.y + shot.vy * dt, 0, HEIGHT);
            shot.life -= dt;

            let hit = (shot.life <= 0);
            const hunter = this.hunter;

            if (!hit && hunter && Phaser.Math.Distance.Between(shot.x, shot.y, hunter.x, hunter.y) < 18)
            {
                hit = true;
                hunter.hits--;

                this.burst(shot.x, shot.y, 0xb9ff66, 4, 90);

                if (hunter.hits === 0)
                {
                    this.burst(hunter.x, hunter.y, 0xb9ff66, 18, 210);
                    this.score += 250;
                    this.hunter = null;
                    this.hunterTimer = 16;
                }
            }

            for (let j = this.crystals.length - 1; !hit && j >= 0; j--)
            {
                const crystal = this.crystals[j];

                if (Phaser.Math.Distance.Between(shot.x, shot.y, crystal.x, crystal.y) < crystal.radius * 0.9)
                {
                    hit = true;

                    this.breakCrystal(j);
                }
            }

            if (hit)
            {
                this.shots.splice(i, 1);
            }
        }
    }

    breakCrystal (index)
    {
        const crystal = this.crystals[index];

        this.crystals.splice(index, 1);
        this.score += CRYSTAL_SCORE[crystal.size];
        this.burst(crystal.x, crystal.y, crystal.color, 5 + crystal.size * 4, 70 + crystal.size * 45);

        if (crystal.size > 1)
        {
            for (let i = 0; i < 2; i++)
            {
                this.addCrystal(crystal.x, crystal.y, crystal.size - 1);
            }
        }
    }

    updateCrystals (dt)
    {
        const ship = this.ship;

        this.crystals.forEach(crystal =>
        {
            const edge = crystal.radius + 4;

            crystal.x = Phaser.Math.Wrap(crystal.x + crystal.vx * dt, -edge, WIDTH + edge);
            crystal.y = Phaser.Math.Wrap(crystal.y + crystal.vy * dt, -edge, HEIGHT + edge);
            crystal.angle += crystal.spin * dt;
        });

        if (!ship.alive || ship.shield > 0)
        {
            return;
        }

        for (let i = this.crystals.length - 1; i >= 0; i--)
        {
            const crystal = this.crystals[i];

            if (Phaser.Math.Distance.Between(ship.x, ship.y, crystal.x, crystal.y) < crystal.radius * 0.8 + 9)
            {
                this.breakCrystal(i);
                this.loseShip();

                return;
            }
        }
    }

    //  The hunter comes in from the edge now and then, and follows the ship.
    updateHunter (dt)
    {
        const ship = this.ship;
        let hunter = this.hunter;

        if (!hunter)
        {
            this.hunterTimer -= dt;

            if (this.hunterTimer <= 0 && this.over <= 0)
            {
                this.hunter = { x: -20, y: Phaser.Math.Between(80, HEIGHT - 80), vx: 60, vy: 0, hits: 2, angle: 0 };
            }

            return;
        }

        const aim = Math.atan2(ship.y - hunter.y, ship.x - hunter.x);

        hunter.vx += Math.cos(aim) * 110 * dt;
        hunter.vy += Math.sin(aim) * 110 * dt;

        const speed = Math.hypot(hunter.vx, hunter.vy);

        if (speed > 125)
        {
            hunter.vx *= 125 / speed;
            hunter.vy *= 125 / speed;
        }

        hunter.x += hunter.vx * dt;
        hunter.y += hunter.vy * dt;
        hunter.angle = Math.atan2(hunter.vy, hunter.vx);

        if (ship.alive && ship.shield <= 0 && Phaser.Math.Distance.Between(ship.x, ship.y, hunter.x, hunter.y) < 22)
        {
            this.burst(hunter.x, hunter.y, 0xb9ff66, 18, 210);
            this.hunter = null;
            this.hunterTimer = 16;
            this.loseShip();
        }
    }

    updateEffects (dt)
    {
        for (let i = this.sparks.length - 1; i >= 0; i--)
        {
            const spark = this.sparks[i];

            spark.x += spark.vx * dt;
            spark.y += spark.vy * dt;
            spark.angle += spark.spin * dt;
            spark.life -= dt;

            if (spark.life <= 0)
            {
                this.sparks.splice(i, 1);
            }
        }

        for (let i = this.rings.length - 1; i >= 0; i--)
        {
            const ring = this.rings[i];

            ring.radius += ring.speed * dt;
            ring.life -= dt;

            if (ring.life <= 0)
            {
                this.rings.splice(i, 1);
            }
        }
    }

    draw ()
    {
        const g = this.graphics;

        g.clear();

        this.crystals.forEach(crystal => this.drawCrystal(g, crystal));

        if (this.hunter)
        {
            this.drawHunter(g, this.hunter);
        }

        if (this.ship.alive)
        {
            this.drawShip(g, this.ship.x, this.ship.y, this.ship.angle, 1, this.ship);
        }

        g.lineStyle(2.5, 0xffffff);

        this.shots.forEach(shot =>
        {
            g.lineBetween(shot.x, shot.y, shot.x - shot.vx * 0.02, shot.y - shot.vy * 0.02);
        });

        this.sparks.forEach(spark =>
        {
            const dx = Math.cos(spark.angle) * spark.length;
            const dy = Math.sin(spark.angle) * spark.length;

            g.lineStyle(1.5, spark.color, Math.min(1, spark.life * 2));
            g.lineBetween(spark.x - dx, spark.y - dy, spark.x + dx, spark.y + dy);
        });

        this.rings.forEach(ring =>
        {
            g.lineStyle(2, ring.color, ring.life * 2);
            g.strokeCircle(ring.x, ring.y, ring.radius);
        });

        this.drawPanel(g);
    }

    drawCrystal (g, crystal)
    {
        const points = crystal.points;
        const radius = crystal.radius;

        //  The transform is part of the command list, like everything else,
        //  so the crystal is drawn around zero and the gradient goes with it.
        g.save();
        g.translateCanvas(crystal.x, crystal.y);
        g.rotateCanvas(crystal.angle);

        g.fillLinearGradientStyle(-radius, -radius, radius, radius, [
            { color: crystal.color, alpha: 0.7 },
            { color: 0x240046, alpha: 0.95, offset: 0.7 },
            { color: 0x03010a }
        ]);

        g.beginPath();
        g.moveTo(points[0], points[1]);

        for (let i = 2; i < points.length; i += 2)
        {
            g.lineTo(points[i], points[i + 1]);
        }

        g.closePath();
        g.fillPath();

        g.lineStyle(1.25, crystal.color, 0.6);

        for (let i = 0; i < points.length; i += 2)
        {
            g.lineBetween(crystal.facetX, crystal.facetY, points[i], points[i + 1]);
        }

        //  The same path is stroked, after it was filled.
        g.lineStyle(2.5, crystal.color);
        g.strokePath();

        g.restore();
    }

    drawShip (g, x, y, angle, scale, ship)
    {
        g.save();
        g.translateCanvas(x, y);
        g.rotateCanvas(angle);
        g.scaleCanvas(scale, scale);

        if (ship && ship.thrust)
        {
            const length = Phaser.Math.FloatBetween(12, 24);

            g.fillLinearGradientStyle(-6, 0, -8 - length, 0, [
                { color: 0xffffff },
                { color: 0xffbe0b, alpha: 0.9, offset: 0.35 },
                { color: 0xff3c38, alpha: 0 }
            ]);
            g.fillTriangle(-6, -4, -6, 4, -8 - length, 0);
        }

        g.fillLinearGradientStyle(-12, 0, 18, 0, [ 0x03045e, 0x0077b6 ]);
        g.beginPath();
        g.moveTo(18, 0);
        g.lineTo(-12, -11);
        g.lineTo(-6, -4);
        g.lineTo(-6, 4);
        g.lineTo(-12, 11);
        g.closePath();
        g.fillPath();

        g.lineStyle(2, 0x4cc9f0);
        g.strokePath();

        g.lineStyle(1.25, 0xcaf0f8, 0.9);
        g.beginPath();
        g.moveTo(-6, -4);
        g.lineTo(7, 0);
        g.lineTo(-6, 4);
        g.strokePath();

        if (ship && ship.shield > 0)
        {
            //  Three arcs, turning. An arc is one quad, however long it is.
            const turn = this.clock * 5;

            g.lineStyle(1.75, 0xcaf0f8, 0.35 + 0.35 * Math.min(1, ship.shield));

            for (let i = 0; i < 3; i++)
            {
                const start = turn + i * Math.PI * 2 / 3;

                g.beginPath();
                g.arc(0, 0, 27, start, start + 1.5);
                g.strokePath();
            }
        }

        g.restore();
    }

    drawHunter (g, hunter)
    {
        const pulse = 0.5 + 0.5 * Math.sin(this.clock * 12);

        g.save();
        g.translateCanvas(hunter.x, hunter.y);
        g.rotateCanvas(hunter.angle);

        g.fillRadialGradientStyle(0, 0, 0, 9, [ { color: 0xffffff, alpha: 0.4 + 0.6 * pulse }, { color: 0xb9ff66, alpha: 0 } ]);
        g.fillCircle(0, 0, 9);

        g.lineStyle(2, 0xb9ff66);
        g.beginPath();
        g.moveTo(16, 0);
        g.lineTo(0, -8);
        g.lineTo(-10, 0);
        g.lineTo(0, 8);
        g.closePath();
        g.strokePath();

        g.beginPath();
        g.moveTo(2, -9);
        g.lineTo(-14, -17);
        g.lineTo(-8, -6);
        g.strokePath();

        g.beginPath();
        g.moveTo(2, 9);
        g.lineTo(-14, 17);
        g.lineTo(-8, 6);
        g.strokePath();

        g.restore();
    }

    drawPanel (g)
    {
        const blink = (this.clock % 1.2 < 0.9);

        this.drawText(g, String(this.score).padStart(6, '0'), 28, 26, 20, 0xcaf0f8);
        this.drawText(g, 'WAVE ' + this.wave, WIDTH - 28, 26, 14, 0x9d7bff, 1, 1);

        if (this.demo)
        {
            this.drawText(g, 'SHARD DRIFT', WIDTH / 2, 150, 44, 0xff4d9d, 1, 0.5);

            if (blink)
            {
                this.drawText(g, 'PRESS SPACE TO PLAY', WIDTH / 2, 470, 16, 0xcaf0f8, 1, 0.5);
            }

            this.drawText(g, 'ARROWS TURN AND THRUST - SPACE FIRES', WIDTH / 2, 510, 10, 0x9d7bff, 0.9, 0.5);

            if (this.best > 0)
            {
                this.drawText(g, 'BEST ' + this.best, WIDTH / 2, 230, 14, 0xffbe0b, 1, 0.5);
            }
        }
        else
        {
            for (let i = 0; i < this.lives; i++)
            {
                this.drawShip(g, 40 + i * 30, 76, -Math.PI / 2, 0.75);
            }

            if (this.over > 0)
            {
                this.drawText(g, 'GAME OVER', WIDTH / 2, 250, 40, 0xff4d9d, 1, 0.5);
            }
        }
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
    backgroundColor: '#05030f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
