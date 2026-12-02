class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('ball', 'assets/sprites/spikedball.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.tileSprite(400, 405, 800, 307, 'mountains').setAlpha(0.55);

        this.matter.world.setBounds(0, 0, 800, 560, 40, true, true, false, true);

        //  Grassy ground (top surface is exact y = 520)
        this.matter.add.rectangle(400, 536, 820, 32, { isStatic: true, friction: 0.95, frictionStatic: 1.0 });
        this.add.image(400, 536, 'platform').setDisplaySize(820, 32).setTint(0x4ade80);

        //  Slingshot post on the left
        this.anchor = { x: 150, y: 422 };
        const postGfx = this.add.graphics();
        postGfx.lineStyle(10, 0x78350f, 1);
        postGfx.lineBetween(150, 520, 150, 456);
        postGfx.lineBetween(150, 456, 134, 418);
        postGfx.lineBetween(150, 456, 166, 418);

        this.aimGfx = this.add.graphics().setDepth(8);
        this.readyBoulder = this.add.image(this.anchor.x, this.anchor.y, 'ball').setDisplaySize(38, 38).setDepth(7);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 60, max: 210 },
            scale: { start: 0.3, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.towerBodies = [];
        this.projectiles = [];
        this.dragging = false;
        this.dragPos = { x: this.anchor.x, y: this.anchor.y };

        //  Impact spark feedback on fast rigid body hits
        this.matter.world.on('collisionstart', (event) =>
        {
            for (const pair of event.pairs)
            {
                const a = pair.bodyA;
                const b = pair.bodyB;
                const relSpeed = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y);
                if (relSpeed > 5 && (a.label === 'boulder' || b.label === 'boulder'))
                {
                    const hit = a.label === 'boulder' ? a.position : b.position;
                    this.sparks.explode(14, hit.x, hit.y);
                }
            }
        });

        //  Header & interactive buttons
        this.add.text(400, 28, 'Rigid Body Stacking', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#1e293b',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.makeButton(695, 86, 'Rebuild (R)', 0x16a34a, () => this.rebuildTower());
        this.makeButton(695, 130, 'Fire Shot', 0xdc2626, () => this.fireBoulder(this.anchor.x, this.anchor.y, 18.2, -6.2));

        this.add.rectangle(400, 568, 760, 28, 0x0f172a, 0.72).setStrokeStyle(1, 0xffffff, 0.25);
        this.add.text(400, 568, 'Drag back on the slingshot to aim & fire a boulder  •  Press R or Rebuild to reset the rigid fortress', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Slingshot drag aiming
        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.x > 610 && pointer.y < 165)
            {
                return;
            }
            this.dragging = true;
            this.readyBoulder.setVisible(false);
            this.updateDragPos(pointer);
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (this.dragging)
            {
                this.updateDragPos(pointer);
            }
        });

        this.input.on('pointerup', () =>
        {
            if (this.dragging)
            {
                this.dragging = false;
                const vx = (this.anchor.x - this.dragPos.x) * 0.22;
                const vy = (this.anchor.y - this.dragPos.y) * 0.22;
                if (Math.hypot(vx, vy) > 2.5)
                {
                    this.fireBoulder(this.dragPos.x, this.dragPos.y, vx, vy);
                }
                this.aimGfx.clear();
                this.readyBoulder.setVisible(true);
            }
        });

        this.input.keyboard.on('keydown-R', () => this.rebuildTower());

        this.rebuildTower();
        this.drawPreviewArc();
    }

    drawPreviewArc ()
    {
        const g = this.aimGfx;
        g.clear();
        const vx = 18.2;
        const vy = -6.2;
        let px = this.anchor.x;
        let py = this.anchor.y;
        let pvy = vy;

        for (let step = 1; step <= 18; step++)
        {
            px += vx * 1.15;
            pvy += 0.26 * 1.15;
            py += pvy * 1.15;
            if (py > 515) break;
            g.fillStyle(0xffffff, 0.75 - step * 0.032);
            g.fillCircle(px, py, 3.2);
        }
    }

    makeButton (x, y, label, fill, onClick)
    {
        const bg = this.add.rectangle(x, y, 122, 34, fill, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true })
            .setDepth(10);

        this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(11);

        bg.on('pointerdown', (p, lx, ly, event) =>
        {
            event.stopPropagation();
            onClick();
        });
    }

    updateDragPos (pointer)
    {
        const dx = pointer.x - this.anchor.x;
        const dy = pointer.y - this.anchor.y;
        const dist = Math.min(115, Math.hypot(dx, dy));
        const angle = Math.atan2(dy, dx);
        this.dragPos.x = this.anchor.x + Math.cos(angle) * dist;
        this.dragPos.y = this.anchor.y + Math.sin(angle) * dist;
    }

    addBlock (x, y, w, h, key, tint = 0xffffff, isCircle = false)
    {
        const img = this.add.image(x, y, key).setDisplaySize(w, h);
        if (tint !== 0xffffff)
        {
            img.setTint(tint);
        }

        const shape = isCircle
            ? { type: 'circle', radius: w * 0.48 }
            : { type: 'rectangle', width: w, height: h };

        const obj = this.matter.add.gameObject(img, {
            shape,
            friction: 0.95,
            frictionStatic: 1.0,
            frictionAir: 0.012,
            restitution: 0.02,
            density: 0.0025,
            slop: 0.01
        });

        this.towerBodies.push(obj);
        return obj;
    }

    rebuildTower ()
    {
        for (const obj of this.towerBodies)
        {
            obj.destroy();
        }
        for (const p of this.projectiles)
        {
            p.destroy();
        }
        this.towerBodies = [];
        this.projectiles = [];
        this.aimGfx.clear();
        this.readyBoulder.setVisible(true);

        //  Flush, zero-overlap rigid stack built upward from exact ground top y = 520
        //  Tier 1: 3 wide pillars (h=60 -> y=490, top=460) + single solid crossbeam (h=16 -> y=452, top=444)
        this.addBlock(492, 490, 40, 60, 'crate');
        this.addBlock(572, 490, 40, 60, 'crate');
        this.addBlock(652, 490, 40, 60, 'crate');
        this.addBlock(572, 452, 206, 16, 'platform', 0xd97706);

        //  Tier 2: 2 balanced crates (h=52 -> y=418, top=392) + single plank (h=16 -> y=384, top=376)
        this.addBlock(516, 418, 44, 52, 'crate');
        this.addBlock(628, 418, 44, 52, 'crate');
        this.addBlock(572, 384, 164, 16, 'platform', 0xb45309);

        //  Tier 3: 2 top crates (h=46 -> y=353, top=330) + capstone (h=16 -> y=322, top=314) + perched slime
        this.addBlock(534, 353, 40, 46, 'crate');
        this.addBlock(610, 353, 40, 46, 'crate');
        this.addBlock(572, 322, 124, 16, 'platform', 0xd97706);
        this.addBlock(572, 296, 36, 36, 'slime', 0xffffff, true);
    }

    fireBoulder (x, y, vx, vy)
    {
        if (this.projectiles.length >= 4)
        {
            this.projectiles.shift().destroy();
        }

        this.aimGfx.clear();
        const img = this.add.image(x, y, 'ball').setDisplaySize(38, 38).setDepth(7);
        const boulder = this.matter.add.gameObject(img, {
            shape: { type: 'circle', radius: 19 },
            density: 0.018,
            restitution: 0.3,
            friction: 0.4,
            frictionAir: 0.002,
            label: 'boulder'
        });
        boulder.setVelocity(vx, vy);
        boulder.setAngularVelocity(0.16);
        this.projectiles.push(boulder);
    }

    update ()
    {
        if (this.dragging)
        {
            const g = this.aimGfx;
            g.clear();

            //  Rubber bands
            g.lineStyle(5, 0x3b1d0a, 0.95);
            g.lineBetween(134, 418, this.dragPos.x, this.dragPos.y);
            g.lineBetween(166, 418, this.dragPos.x, this.dragPos.y);

            //  Dotted predicted trajectory
            const vx = (this.anchor.x - this.dragPos.x) * 0.22;
            const vy = (this.anchor.y - this.dragPos.y) * 0.22;
            let px = this.dragPos.x;
            let py = this.dragPos.y;
            let pvy = vy;

            for (let step = 1; step <= 26; step++)
            {
                px += vx * 1.15;
                pvy += 0.26 * 1.15;
                py += pvy * 1.15;
                if (py > 520)
                {
                    break;
                }
                g.fillStyle(0xffffff, 1 - step / 28);
                g.fillCircle(px, py, 3.5);
            }

            g.fillStyle(0xef4444, 0.9);
            g.fillCircle(this.dragPos.x, this.dragPos.y, 14);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#38bdf8',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 0.95 },
            positionIterations: 10,
            velocityIterations: 8
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
