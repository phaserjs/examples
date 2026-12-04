const tunnelFrag = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float time;
uniform vec2 resolution;
uniform float tunnelScroll;
uniform float tunnelTwist;
uniform float speedBoost;
uniform vec2 centerOffset;

varying vec2 outTexCoord;

//  Inigo Quilez cosine palette: https://iquilezles.org/articles/palettes/
vec3 iqPalette (float t, vec3 a, vec3 b, vec3 c, vec3 d)
{
    return a + b * cos(6.28318 * (c * t + d));
}

void main ()
{
    float aspect = resolution.x / resolution.y;
    vec2 uv = (outTexCoord - 0.5) * vec2(aspect, 1.0);
    vec2 p = uv - centerOffset;

    float r = length(p);
    float angle = atan(p.y, p.x);

    //  Polar tunnel depth projection
    float z = 1.0 / (r + 0.065);
    float flow = z * 1.15 - tunnelScroll * 4.8;

    //  Concentric glowing radial speed rings
    float ringWave = 0.5 + 0.5 * sin(flow * 4.6);
    float rings = pow(ringWave, 5.0);
    float fineRings = pow(0.5 + 0.5 * sin(flow * 13.8), 8.0);

    //  Longitudinal energy conduits spiralling along the tunnel walls
    float twistAngle = angle + sin(z * 0.32 - tunnelScroll * 1.1) * 0.45 + tunnelTwist;
    float conduits = pow(0.5 + 0.5 * cos(twistAngle * 12.0), 6.0);
    float streaks = pow(0.5 + 0.5 * sin(angle * 32.0 + flow * 2.2), 10.0);

    //  Electric cyan, cobalt, and neon violet palette
    vec3 baseCol = iqPalette(
        z * 0.10 - tunnelScroll * 0.22 + speedBoost * 0.15,
        vec3(0.18, 0.26, 0.52),
        vec3(0.24, 0.34, 0.48),
        vec3(1.0, 1.0, 1.0),
        vec3(0.58, 0.72, 0.92)
    );

    vec3 ringCol = mix(vec3(0.10, 0.85, 1.0), vec3(0.82, 0.32, 1.0), 0.5 + 0.5 * sin(z * 0.65 - time * 1.8));
    vec3 col = baseCol * (0.28 + 0.72 * conduits);
    col += ringCol * (rings * 1.05 + fineRings * 0.45);
    col += vec3(0.55, 0.95, 1.0) * streaks * (0.35 + speedBoost * 0.85);

    //  Depth fog toward the vanishing point + incandescent center portal glow
    float depthFade = smoothstep(0.04, 0.42, r);
    col *= 0.22 + 0.95 * depthFade;

    float coreGlow = exp(-r * 6.8) * (1.05 + speedBoost * 0.65);
    col += vec3(0.35, 0.82, 1.0) * coreGlow;
    col += vec3(0.95, 0.98, 1.0) * exp(-r * 18.0) * 0.9;

    //  Rim aura highlight where the ship banks around the tunnel wall
    float rimRing = exp(-abs(r - 0.34) * 28.0);
    col += vec3(0.20, 0.75, 1.0) * rimRing * (0.18 + speedBoost * 0.25);

    //  Subtle edge vignette
    float vig = 1.0 - smoothstep(0.52, 1.18, length(uv));
    col *= 0.75 + 0.25 * vig;

    gl_FragColor = vec4(col, 1.0);
}
`;

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.tunnelScroll = 0;
        this.tunnelTwist = 0;
        this.speedBoost = 0;
        this.shipAngle = Math.PI * 0.5;
        this.angularVel = 0;
        this.autoPilot = true;
        this.pointerTargetAngle = null;
        this.score = 0;
        this.orbs = [];
        this.rimRx = 225;
        this.rimRy = 185;
    }

    preload ()
    {
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Full-screen polar hyperspace tunnel shader
        this.tunnelShader = this.add.shader({
            name: 'HyperspaceTunnelShader',
            fragmentSource: tunnelFrag,
            initialUniforms: {
                time: 0,
                resolution: [ 800, 600 ],
                tunnelScroll: 0.0,
                tunnelTwist: 0.0,
                speedBoost: 0.0,
                centerOffset: [ 0.0, 0.0 ]
            },
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', (this.game.loop.time % 1000000) / 1000);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
                setUniform('tunnelScroll', this.tunnelScroll);
                setUniform('tunnelTwist', this.tunnelTwist);
                setUniform('speedBoost', this.speedBoost);
                setUniform('centerOffset', [
                    -Math.cos(this.shipAngle) * 0.08,
                    Math.sin(this.shipAngle) * 0.08
                ]);
            }
        }, 400, 300, 800, 600);

        //  x2kship banking around the tunnel rim (faces UP by default)
        this.ship = this.add.image(400, 300 + this.rimRy, 'ship')
            .setScale(0.92)
            .setDepth(12);

        //  Glowing engine trail following the ship around the rim
        this.shipTrail = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            follow: this.ship,
            speed: { min: 15, max: 55 },
            scale: { start: 0.24, end: 0 },
            alpha: { start: 0.85, end: 0 },
            lifespan: 260,
            frequency: 22,
            blendMode: 'ADD'
        }).setDepth(10);

        //  Pickup burst emitter when collecting orb-blue
        this.pickupEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white', 'green' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.34, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        //  Pre-warm 8 approaching orb-blue pickups staggered along tunnel depth
        for (let i = 0; i < 8; i++)
        {
            const depth = 0.14 + (i / 8) * 0.84;
            const laneAngle = (i * 0.85) + 0.4;
            const halo = this.add.image(400, 300, 'flares', 'blue')
                .setBlendMode(Phaser.BlendModes.ADD)
                .setDepth(7);

            const sprite = this.add.image(400, 300, 'orb')
                .setDepth(8);

            this.orbs.push({
                sprite: sprite,
                halo: halo,
                angle: laneAngle,
                depth: depth,
                speed: 0.34 + (i % 3) * 0.04
            });
        }

        //  Keyboard controls: Left/Right arrows + A/D
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D');

        //  Pointer steers toward cursor polar angle around tunnel center
        this.input.on('pointermove', (pointer) =>
        {
            this.autoPilot = false;
            this.pointerTargetAngle = Math.atan2(pointer.y - 300, pointer.x - 400);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.autoPilot = false;
            this.pointerTargetAngle = Math.atan2(pointer.y - 300, pointer.x - 400);
        });

        //  HUD
        this.add.text(400, 24, 'HYPERSPACE TUNNEL DODGE', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#e5f8ff',
            stroke: '#071226',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(30);

        this.scoreText = this.add.text(18, 24, 'ORBS: 0', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#73ecff',
            stroke: '#071226',
            strokeThickness: 3
        }).setOrigin(0, 0.5).setDepth(30);

        this.add.text(400, 572, 'Left / Right arrows, A / D, or pointer to steer around the rim', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#b8e0ff',
            stroke: '#071226',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(30);
    }

    respawnOrb (orb)
    {
        orb.depth = 0.05;
        orb.angle = Phaser.Math.FloatBetween(-Math.PI, Math.PI);
        orb.speed = Phaser.Math.FloatBetween(0.32, 0.44);
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);

        //  Advance tunnel speed and decay pickup speed boost
        this.speedBoost = Math.max(0, this.speedBoost - dt * 1.4);
        const speedMult = 1.0 + this.speedBoost * 0.9;
        this.tunnelScroll += dt * speedMult;

        //  Keyboard input overrides auto-pilot and pointer steering
        const leftDown = this.cursors.left.isDown || this.keys.A.isDown;
        const rightDown = this.cursors.right.isDown || this.keys.D.isDown;

        let targetAngVel = 0;

        if (leftDown || rightDown)
        {
            this.autoPilot = false;
            this.pointerTargetAngle = null;
            targetAngVel = (rightDown ? 1 : 0) * 3.1 - (leftDown ? 1 : 0) * 3.1;
        }
        else if (this.autoPilot)
        {
            //  Auto-pilot steers smoothly toward the closest approaching orb
            let nearest = this.orbs[0];

            for (let i = 1; i < this.orbs.length; i++)
            {
                if (this.orbs[i].depth > nearest.depth && this.orbs[i].depth < 1.0)
                {
                    nearest = this.orbs[i];
                }
            }

            const diff = Phaser.Math.Angle.Wrap(nearest.angle - this.shipAngle);
            targetAngVel = Phaser.Math.Clamp(diff * 4.5, -2.9, 2.9);
        }
        else if (this.pointerTargetAngle !== null)
        {
            const diff = Phaser.Math.Angle.Wrap(this.pointerTargetAngle - this.shipAngle);
            targetAngVel = Phaser.Math.Clamp(diff * 6.5, -3.8, 3.8);
        }

        this.angularVel = Phaser.Math.Linear(this.angularVel, targetAngVel, Math.min(1, dt * 10.0));
        this.shipAngle = Phaser.Math.Angle.Wrap(this.shipAngle + this.angularVel * dt);
        this.tunnelTwist += this.angularVel * dt * 0.28;

        //  Position x2kship along the elliptical tunnel rim, pointing inward with banking roll
        const shipX = 400 + Math.cos(this.shipAngle) * this.rimRx;
        const shipY = 300 + Math.sin(this.shipAngle) * this.rimRy;
        this.ship.setPosition(shipX, shipY);

        const inwardAngle = Math.atan2(300 - shipY, 400 - shipX);
        const bankTilt = Phaser.Math.Clamp(this.angularVel * 0.16, -0.5, 0.5);
        this.ship.setRotation(inwardAngle + Math.PI * 0.5 + bankTilt);

        //  Update radial orb-blue pickups flying outward from the vanishing point
        for (let i = 0; i < this.orbs.length; i++)
        {
            const orb = this.orbs[i];
            orb.depth += orb.speed * speedMult * dt;

            //  Perspective radial expansion: slow near vanishing point, rapid near rim
            const radialFactor = Math.pow(orb.depth, 1.75);
            const ox = 400 + Math.cos(orb.angle) * this.rimRx * radialFactor * 1.15;
            const oy = 300 + Math.sin(orb.angle) * this.rimRy * radialFactor * 1.15;

            const orbScale = 0.20 + radialFactor * 1.25;
            const orbAlpha = Phaser.Math.Clamp(orb.depth * 3.2, 0, 1);

            orb.sprite.setPosition(ox, oy).setScale(orbScale).setAlpha(orbAlpha);
            orb.halo.setPosition(ox, oy).setScale(orbScale * 0.55).setAlpha(orbAlpha * 0.72);

            //  Check collection as orb crosses the ship's rim plane
            if (orb.depth >= 0.80 && orb.depth <= 1.06)
            {
                const angDiff = Math.abs(Phaser.Math.Angle.Wrap(orb.angle - this.shipAngle));

                if (angDiff < 0.30)
                {
                    this.pickupEmitter.explode(16, ox, oy);
                    this.score += 1;
                    this.speedBoost = Math.min(1.2, this.speedBoost + 0.75);
                    this.scoreText.setText('ORBS: ' + this.score);
                    this.respawnOrb(orb);
                    continue;
                }
            }

            if (orb.depth > 1.22)
            {
                this.respawnOrb(orb);
            }
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#020512',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
