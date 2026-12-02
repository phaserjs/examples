class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('bumper', 'assets/sprites/spikedball.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.matter.world.setBounds(10, 60, 780, 480);
        this.matter.add.mouseSpring({ length: 1, stiffness: 0.55 });

        //  Stepped obstacle course with high-contrast stone ledges
        const steps = [
            { x: 115, y: 268, w: 150, h: 24 },
            { x: 255, y: 342, w: 130, h: 24 },
            { x: 390, y: 416, w: 130, h: 24 },
            { x: 525, y: 486, w: 130, h: 24 }
        ];

        const stepGfx = this.add.graphics();
        for (const s of steps)
        {
            this.matter.add.rectangle(s.x, s.y, s.w, s.h, { isStatic: true, friction: 0.4, restitution: 0.35 });
            stepGfx.fillStyle(0x475569, 0.96);
            stepGfx.fillRoundedRect(s.x - s.w * 0.5, s.y - s.h * 0.5, s.w, s.h, 5);
            stepGfx.lineStyle(2, 0xcbd5e1, 0.9);
            stepGfx.strokeRoundedRect(s.x - s.w * 0.5, s.y - s.h * 0.5, s.w, s.h, 5);
            stepGfx.fillStyle(0x94a3b8, 0.7);
            stepGfx.fillRect(s.x - s.w * 0.5 + 4, s.y - s.h * 0.5 + 2, s.w - 8, 5);
        }

        //  Floor & bouncy pinball obstacle
        this.matter.add.rectangle(400, 536, 780, 26, { isStatic: true, friction: 0.6 });
        stepGfx.fillStyle(0x334155, 1);
        stepGfx.fillRect(10, 523, 780, 26);
        stepGfx.lineStyle(2, 0x94a3b8, 0.85);
        stepGfx.lineBetween(10, 523, 790, 523);

        this.matter.add.circle(475, 290, 28, { isStatic: true, restitution: 1.2 });
        this.add.image(475, 290, 'bumper').setDisplaySize(58, 58);

        //  Stack of small crates on the far right to crash into
        for (let i = 0; i < 3; i++)
        {
            this.matter.add.image(675, 495 - i * 34, 'crate', null, {
                friction: 0.5,
                restitution: 0.3,
                density: 0.0012
            });
        }

        this.ragdolls = [];
        this.dollGfx = this.add.graphics();
        this.manual = false;
        this.autoTimer = 0;

        //  Header & interactive buttons
        this.add.text(400, 28, 'Ragdoll', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0d14',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.makeButton(695, 92, 'Launch New', 0x2563eb, () =>
        {
            this.manual = true;
            this.spawnRagdoll(115, 165, 10.5, -3.5);
        });

        this.makeButton(695, 136, 'Clear All', 0x475569, () =>
        {
            this.manual = true;
            this.clearRagdolls();
            this.spawnRagdoll(115, 165, 9.5, -3);
        });

        this.add.text(400, 570, 'Drag any limb with the mouse to fling  •  SPACE or button launches a new ragdoll', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#0a0d14',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.spawnRagdoll(115, 165, 10.5, -3.5);
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
        });

        //  Launch two staggered ragdolls so one tumbles down the stairs & one bounces off the bumper
        this.spawnRagdoll(125, 155, 3.8, -1.2);
        this.spawnRagdoll(315, 195, 5.4, -2.4);
    }

    makeButton (x, y, label, fill, onClick)
    {
        const bg = this.add.rectangle(x, y, 118, 34, fill, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.65)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        bg.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            onClick();
        });
    }

    spawnRagdoll (x, y, vx, vy)
    {
        if (this.ragdolls.length >= 3)
        {
            this.destroyRagdoll(this.ragdolls.shift());
        }

        const MatterBody = Phaser.Physics.Matter.Matter.Body;
        const group = this.matter.world.nextGroup(true);
        const palette = [ 0x38bdf8, 0xf97316, 0x4ade80 ];
        const color = palette[this.ragdolls.length % palette.length];
        const partOpts = {
            collisionFilter: { group },
            friction: 0.4,
            restitution: 0.45,
            density: 0.0025,
            chamfer: { radius: 6 }
        };

        //  10 articulated rigid bodies
        const head = this.matter.add.circle(x, y - 34, 15, { ...partOpts, chamfer: undefined });
        const torso = this.matter.add.rectangle(x, y, 22, 42, partOpts);
        const lUpperArm = this.matter.add.rectangle(x - 22, y - 10, 26, 11, partOpts);
        const lLowerArm = this.matter.add.rectangle(x - 46, y - 10, 24, 10, partOpts);
        const rUpperArm = this.matter.add.rectangle(x + 22, y - 10, 26, 11, partOpts);
        const rLowerArm = this.matter.add.rectangle(x + 46, y - 10, 24, 10, partOpts);
        const lThigh = this.matter.add.rectangle(x - 8, y + 34, 13, 30, partOpts);
        const lShin = this.matter.add.rectangle(x - 8, y + 62, 11, 28, partOpts);
        const rThigh = this.matter.add.rectangle(x + 8, y + 34, 13, 30, partOpts);
        const rShin = this.matter.add.rectangle(x + 8, y + 62, 11, 28, partOpts);

        const bodies = [ head, torso, lUpperArm, lLowerArm, rUpperArm, rLowerArm, lThigh, lShin, rThigh, rShin ];

        //  9 simulated pin joints connecting the skeleton
        const joint = (a, b, pA, pB, stiff = 0.78) => this.matter.add.constraint(a, b, 0, stiff, { pointA: pA, pointB: pB });
        const constraints = [
            joint(head, torso, { x: 0, y: 14 }, { x: 0, y: -20 }, 0.7),
            joint(torso, lUpperArm, { x: -10, y: -14 }, { x: 11, y: 0 }),
            joint(lUpperArm, lLowerArm, { x: -11, y: 0 }, { x: 10, y: 0 }),
            joint(torso, rUpperArm, { x: 10, y: -14 }, { x: -11, y: 0 }),
            joint(rUpperArm, rLowerArm, { x: 11, y: 0 }, { x: -10, y: 0 }),
            joint(torso, lThigh, { x: -7, y: 19 }, { x: 0, y: -13 }),
            joint(lThigh, lShin, { x: 0, y: 13 }, { x: 0, y: -12 }),
            joint(torso, rThigh, { x: 7, y: 19 }, { x: 0, y: -13 }),
            joint(rThigh, rShin, { x: 0, y: 13 }, { x: 0, y: -12 })
        ];

        //  Give comical launch impulse & tumble spin
        for (const b of bodies)
        {
            MatterBody.setVelocity(b, { x: vx, y: vy });
        }
        MatterBody.setAngularVelocity(torso, 0.16);
        MatterBody.setVelocity(head, { x: vx + 1.5, y: vy - 1.5 });

        this.ragdolls.push({
            color,
            head,
            torso,
            limbs: [
                { body: lUpperArm, len: 26, w: 11 },
                { body: lLowerArm, len: 24, w: 10 },
                { body: rUpperArm, len: 26, w: 11 },
                { body: rLowerArm, len: 24, w: 10 },
                { body: lThigh, len: 30, w: 13, vertical: true },
                { body: lShin, len: 28, w: 11, vertical: true },
                { body: rThigh, len: 30, w: 13, vertical: true },
                { body: rShin, len: 28, w: 11, vertical: true }
            ],
            bodies,
            constraints
        });
    }

    destroyRagdoll (doll)
    {
        for (const c of doll.constraints)
        {
            this.matter.world.removeConstraint(c);
        }
        for (const b of doll.bodies)
        {
            this.matter.world.remove(b);
        }
    }

    clearRagdolls ()
    {
        while (this.ragdolls.length > 0)
        {
            this.destroyRagdoll(this.ragdolls.pop());
        }
    }

    update (time, delta)
    {
        if (!this.manual)
        {
            this.autoTimer += delta;
            if (this.autoTimer >= 3400)
            {
                this.autoTimer = 0;
                this.spawnRagdoll(125, 170, Phaser.Math.FloatBetween(8.5, 11.5), -3);
            }
        }

        const g = this.dollGfx;
        g.clear();

        for (const doll of this.ragdolls)
        {
            //  Draw articulated limbs
            for (const limb of doll.limbs)
            {
                const b = limb.body;
                const half = limb.len * 0.48;
                const a = limb.vertical ? b.angle + Math.PI / 2 : b.angle;
                const dx = Math.cos(a) * half;
                const dy = Math.sin(a) * half;

                g.lineStyle(limb.w + 4, 0x0f172a, 0.9);
                g.lineBetween(b.position.x - dx, b.position.y - dy, b.position.x + dx, b.position.y + dy);
                g.lineStyle(limb.w, doll.color, 1);
                g.lineBetween(b.position.x - dx, b.position.y - dy, b.position.x + dx, b.position.y + dy);
            }

            //  Draw torso
            const tb = doll.torso;
            const ta = tb.angle + Math.PI / 2;
            const tdx = Math.cos(ta) * 16;
            const tdy = Math.sin(ta) * 16;
            g.lineStyle(26, 0x0f172a, 0.95);
            g.lineBetween(tb.position.x - tdx, tb.position.y - tdy, tb.position.x + tdx, tb.position.y + tdy);
            g.lineStyle(20, doll.color, 1);
            g.lineBetween(tb.position.x - tdx, tb.position.y - tdy, tb.position.x + tdx, tb.position.y + tdy);

            //  Draw head with expressive eyes
            const hb = doll.head;
            g.fillStyle(0xfef08a, 1);
            g.fillCircle(hb.position.x, hb.position.y, 15);
            g.lineStyle(3, 0x0f172a, 1);
            g.strokeCircle(hb.position.x, hb.position.y, 15);

            const ex = Math.cos(hb.angle) * 5;
            const ey = Math.sin(hb.angle) * 5;
            const px = -Math.sin(hb.angle) * 4;
            const py = Math.cos(hb.angle) * 4;
            g.fillStyle(0x0f172a, 1);
            g.fillCircle(hb.position.x + ex - px, hb.position.y + ey - py, 2.5);
            g.fillCircle(hb.position.x - ex - px, hb.position.y - ey - py, 2.5);

            //  Highlight simulated pin joints in glowing gold
            for (const c of doll.constraints)
            {
                const ca = c.bodyA.angle;
                const jx = c.bodyA.position.x + c.pointA.x * Math.cos(ca) - c.pointA.y * Math.sin(ca);
                const jy = c.bodyA.position.y + c.pointA.x * Math.sin(ca) + c.pointA.y * Math.cos(ca);
                g.fillStyle(0xfde047, 1);
                g.fillCircle(jx, jy, 4);
                g.lineStyle(1.5, 0x0f172a, 1);
                g.strokeCircle(jx, jy, 4);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#161922',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1.0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
