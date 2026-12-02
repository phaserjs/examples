class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('block', 'assets/sprites/block.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('car', 'assets/sprites/car-yellow.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Water bay below the bridge span
        this.add.rectangle(400, 540, 800, 130, 0x0284c7, 0.78);
        this.waveGfx = this.add.graphics();

        //  Solid stone piers on left and right banks
        this.matter.add.rectangle(68, 456, 140, 230, { isStatic: true, friction: 0.7 });
        this.matter.add.rectangle(732, 456, 140, 230, { isStatic: true, friction: 0.7 });

        for (let y = 374; y <= 510; y += 64)
        {
            this.add.image(34, y, 'block').setDisplaySize(68, 64).setTint(0x94a3b8);
            this.add.image(102, y, 'block').setDisplaySize(68, 64).setTint(0x94a3b8);
            this.add.image(698, y, 'block').setDisplaySize(68, 64).setTint(0x94a3b8);
            this.add.image(766, y, 'block').setDisplaySize(68, 64).setTint(0x94a3b8);
        }

        this.matter.add.mouseSpring({ length: 1, stiffness: 0.35 });

        this.bridgeGfx = this.add.graphics();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 60, max: 180 },
            scale: { start: 0.3, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        });

        this.bridgeBodies = [];
        this.springs = [];
        this.loads = [];
        this.snappedCount = 0;

        //  Header & strain legend
        this.add.text(400, 28, 'Elastic Structures', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0c192c',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.strainText = this.add.text(400, 68, 'Peak Strain: 100%  •  Broken Joints: 0  (Green = Safe, Yellow = Bent, Red = Snapping!)', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#e0f2fe',
            stroke: '#0c192c',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.makeButton(128, 114, 'Drop Crate', 0xd97706, () => this.dropCrate(Phaser.Math.Between(270, 530), 145));
        this.makeButton(264, 114, 'Send Car', 0x2563eb, () => this.spawnCar(175, 292));
        this.makeButton(678, 114, 'Rebuild (R)', 0x16a34a, () => this.rebuildBridge());

        this.add.text(400, 570, 'Click above the bridge to drop heavy crates & overload springs  •  Drag nodes with mouse  •  R: Rebuild', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#082f49',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.input.on('pointerdown', (pointer) =>
        {
            //  If the pointer lands near any bridge pin, plank, or existing load, abort crate drop so mouseSpring can drag it cleanly
            if (this.isNearBridgeOrBody(pointer.x, pointer.y))
            {
                return;
            }

            if (pointer.y > 140 && pointer.y < 330 && pointer.x > 165 && pointer.x < 635)
            {
                this.dropCrate(pointer.x, pointer.y);
            }
        });

        this.input.keyboard.on('keydown-R', () => this.rebuildBridge());

        this.rebuildBridge();
    }

    isNearBridgeOrBody (x, y)
    {
        for (const u of this.uppers)
        {
            if (Phaser.Math.Distance.Between(x, y, u.position.x, u.position.y) < 32)
            {
                return true;
            }
        }
        for (const p of this.planks)
        {
            if (Phaser.Math.Distance.Between(x, y, p.position.x, p.position.y) < 36)
            {
                return true;
            }
        }
        for (const l of this.loads)
        {
            if (l.active && Phaser.Math.Distance.Between(x, y, l.x, l.y) < 42)
            {
                return true;
            }
        }
        return false;
    }

    makeButton (x, y, label, fill, onClick)
    {
        const bg = this.add.rectangle(x, y, 116, 32, fill, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.7)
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

    rebuildBridge ()
    {
        for (const s of this.springs)
        {
            if (!s.broken)
            {
                this.matter.world.removeConstraint(s.constraint);
            }
        }
        for (const b of this.bridgeBodies)
        {
            this.matter.world.remove(b);
        }
        for (const l of this.loads)
        {
            l.destroy();
        }

        this.springs = [];
        this.bridgeBodies = [];
        this.loads = [];
        this.snappedCount = 0;

        const bridgeGroup = this.matter.world.nextGroup(true);
        const spans = 7;
        const leftX = 148;
        const rightX = 652;
        const step = (rightX - leftX) / spans;
        const deckY = 342;
        const topY = 258;

        //  Solid deck planks linked with elastic springs
        const planks = [];
        for (let i = 0; i < spans; i++)
        {
            const px = leftX + (i + 0.5) * step;
            const plank = this.matter.add.rectangle(px, deckY, step + 2, 16, {
                collisionFilter: { group: bridgeGroup },
                chamfer: { radius: 4 },
                density: 0.004,
                friction: 0.7,
                frictionAir: 0.025
            });
            planks.push(plank);
            this.bridgeBodies.push(plank);
        }

        //  Upper truss nodes forming spring triangles above deck
        const uppers = [];
        for (let i = 0; i < spans - 1; i++)
        {
            const ux = leftX + (i + 1) * step;
            const node = this.matter.add.circle(ux, topY, 9, {
                collisionFilter: { group: bridgeGroup },
                density: 0.0025,
                frictionAir: 0.03
            });
            uppers.push(node);
            this.bridgeBodies.push(node);
        }

        //  Helper to register a breakable spring constraint
        const addSpring = (bodyA, bodyB, stiffness, breakRatio, isWorld = false, worldPt = null, ptB = null) =>
        {
            let c;
            let restLen;
            if (isWorld)
            {
                const bx = bodyB.position.x + (ptB ? ptB.x : 0);
                const by = bodyB.position.y + (ptB ? ptB.y : 0);
                restLen = Math.hypot(bx - worldPt.x, by - worldPt.y);
                c = this.matter.add.worldConstraint(bodyB, restLen, stiffness, {
                    pointA: worldPt,
                    pointB: ptB || { x: 0, y: 0 },
                    damping: 0.04
                });
            }
            else
            {
                restLen = Math.hypot(bodyA.position.x - bodyB.position.x, bodyA.position.y - bodyB.position.y);
                c = this.matter.add.constraint(bodyA, bodyB, restLen, stiffness, { damping: 0.04 });
            }
            this.springs.push({ constraint: c, restLen: Math.max(restLen, 18), breakRatio, broken: false, isWorld, worldPt });
        };

        //  Pin ends of bridge deck & top truss to stone piers
        addSpring(null, planks[0], 0.55, 1.55, true, { x: leftX - 4, y: deckY }, { x: -step * 0.45, y: 0 });
        addSpring(null, planks[spans - 1], 0.55, 1.55, true, { x: rightX + 4, y: deckY }, { x: step * 0.45, y: 0 });
        addSpring(null, uppers[0], 0.24, 1.42, true, { x: leftX - 4, y: deckY - 6 });
        addSpring(null, uppers[uppers.length - 1], 0.24, 1.42, true, { x: rightX + 4, y: deckY - 6 });

        //  Chain adjacent planks horizontally
        for (let i = 0; i < spans - 1; i++)
        {
            const c = this.matter.add.constraint(planks[i], planks[i + 1], 4, 0.55, {
                pointA: { x: step * 0.48, y: 0 },
                pointB: { x: -step * 0.48, y: 0 },
                damping: 0.05
            });
            this.springs.push({ constraint: c, restLen: 22, breakRatio: 1.85, broken: false, isDeckJoint: true });
        }

        //  Upper chord & diagonal truss springs
        for (let i = 0; i < uppers.length - 1; i++)
        {
            addSpring(uppers[i], uppers[i + 1], 0.26, 1.4);
        }
        for (let i = 0; i < uppers.length; i++)
        {
            addSpring(uppers[i], planks[i], 0.2, 1.38);
            addSpring(uppers[i], planks[i + 1], 0.2, 1.38);
        }

        this.planks = planks;
        this.uppers = uppers;

        //  Start with vehicle + crate load so bridge immediately displays elastic sag
        this.spawnCar(255, 296);
        this.dropCrate(435, 290);
    }

    spawnCar (x, y)
    {
        const car = this.matter.add.image(x, y, 'car');
        car.setDisplaySize(74, 36);
        car.setFriction(0.35).setDensity(0.0085).setBounce(0.1);
        car.setVelocity(4.2, 0);
        car.isCar = true;
        this.loads.push(car);
    }

    dropCrate (x, y)
    {
        const crate = this.matter.add.image(x, y, 'crate');
        crate.setDisplaySize(44, 44);
        crate.setFriction(0.6).setDensity(0.011).setBounce(0.12);
        this.loads.push(crate);
    }

    update (time)
    {
        //  Keep cars gently driving across the bridge deck
        for (let i = this.loads.length - 1; i >= 0; i--)
        {
            const l = this.loads[i];
            if (l.isCar && l.x < 680 && l.y < 430)
            {
                l.setVelocityX(Math.max(l.body.velocity.x, 2.8));
            }
            if (l.y > 630 || l.x > 840)
            {
                l.destroy();
                this.loads.splice(i, 1);
            }
        }

        //  Animated water surface waves
        const wg = this.waveGfx;
        wg.clear();
        wg.lineStyle(3, 0x7dd3fc, 0.75);
        for (let x = 138; x < 662; x += 28)
        {
            const wy = 476 + Math.sin(time * 0.004 + x * 0.04) * 4;
            wg.lineBetween(x, wy, x + 16, wy);
        }

        //  Draw springs colored by live strain and snap overloaded joints
        const g = this.bridgeGfx;
        g.clear();
        let maxRatio = 1;

        for (const s of this.springs)
        {
            if (s.broken)
            {
                continue;
            }

            const c = s.constraint;
            const pA = s.isWorld ? s.worldPt : this.worldPoint(c.bodyA, c.pointA);
            const pB = this.worldPoint(c.bodyB, c.pointB);
            const dist = Math.hypot(pB.x - pA.x, pB.y - pA.y);
            const ratio = dist / s.restLen;

            if (ratio > maxRatio)
            {
                maxRatio = ratio;
            }

            if (ratio > s.breakRatio)
            {
                s.broken = true;
                this.snappedCount++;
                this.matter.world.removeConstraint(c);
                this.sparks.explode(14, (pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5);
                continue;
            }

            if (s.isDeckJoint)
            {
                continue;
            }

            const col = ratio > 1.2 ? 0xef4444 : (ratio > 1.07 ? 0xfacc15 : 0x4ade80);
            g.lineStyle(4, col, 0.92);
            g.lineBetween(pA.x, pA.y, pB.x, pB.y);
        }

        //  Draw wooden deck planks synced to Matter bodies
        for (const p of this.planks)
        {
            const half = 37;
            const dx = Math.cos(p.angle) * half;
            const dy = Math.sin(p.angle) * half;
            g.lineStyle(16, 0x78350f, 1);
            g.lineBetween(p.position.x - dx, p.position.y - dy, p.position.x + dx, p.position.y + dy);
            g.lineStyle(10, 0xd97706, 1);
            g.lineBetween(p.position.x - dx, p.position.y - dy, p.position.x + dx, p.position.y + dy);
        }

        //  Draw glowing pin-joint rivets at upper truss nodes
        for (const u of this.uppers)
        {
            g.fillStyle(0xf8fafc, 1);
            g.fillCircle(u.position.x, u.position.y, 7);
            g.lineStyle(2, 0x0f172a, 1);
            g.strokeCircle(u.position.x, u.position.y, 7);
        }

        this.strainText.setText(`Peak Strain: ${Math.round(maxRatio * 100)}%  •  Broken Joints: ${this.snappedCount}  (Green = Safe, Yellow = Bent, Red = Snapping!)`);
    }

    worldPoint (body, offset)
    {
        if (!offset)
        {
            return body.position;
        }
        const cos = Math.cos(body.angle);
        const sin = Math.sin(body.angle);
        return {
            x: body.position.x + offset.x * cos - offset.y * sin,
            y: body.position.y + offset.x * sin + offset.y * cos
        };
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c2340',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 0.9 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
