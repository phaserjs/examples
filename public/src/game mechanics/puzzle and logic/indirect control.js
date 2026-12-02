class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('block', 'assets/sprites/block.png');
        this.load.spritesheet('walker', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('saw', 'assets/sprites/saw.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600).setTint(0x6b7280);

        //  Stone walkway floor
        for (let x = 25; x < 800; x += 50)
        {
            this.add.image(x, 455, 'block').setDisplaySize(50, 50).setTint(0x475569).setDepth(2);
        }

        //  Safe EXIT portal on the left
        this.exitX = 82;
        this.add.rectangle(this.exitX, 388, 64, 84, 0x052e16, 0.9).setStrokeStyle(3, 0x4ade80).setDepth(3);
        this.exitStar = this.add.image(this.exitX, 386, 'star').setScale(0.38).setDepth(4);
        this.add.text(this.exitX, 330, 'SAFE EXIT', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#4ade80',
            backgroundColor: '#052e16dd', padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(5);

        //  Spawn hatch overhead (left-center) dropping walkers marching RIGHT toward the saw!
        this.spawnX = 240;
        this.add.rectangle(this.spawnX, 170, 84, 24, 0x334155).setStrokeStyle(2, 0x94a3b8).setDepth(5);
        this.add.text(this.spawnX, 146, 'SPAWN HATCH', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(5);

        //  Spinning saw hazard on the right
        this.sawX = 710;
        this.saw = this.add.image(this.sawX, 412, 'saw').setScale(0.62).setTint(0xf87171).setDepth(6);
        this.add.text(this.sawX, 344, 'HAZARD', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fb7185',
            backgroundColor: '#450a0add', padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(6);

        this.roleGfx = this.add.graphics().setDepth(11);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'red' ],
            speed: { min: 45, max: 140 },
            scale: { start: 0.38, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.add.text(400, 28, 'Indirect Control', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.hudText = this.add.text(400, 72, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fde047',
            backgroundColor: '#0f172acc', padding: { x: 12, y: 5 }
        }).setOrigin(0.5).setDepth(20);

        //  Role assignment buttons
        this.activeRole = 'BLOCKER';
        this.btnBlocker = this.makeBtn(300, 514, 'Role: BLOCKER', 0xdc2626, () => this.setRole('BLOCKER'));
        this.btnRelease = this.makeBtn(455, 514, 'Role: RELEASE', 0x0284c7, () => this.setRole('RELEASE'));
        this.makeBtn(598, 514, 'Spawn +1', 0x15803d, () => this.spawnWalker(this.spawnX, 190));

        this.add.text(400, 568, 'You cannot steer walkers directly — click any walker to assign a BLOCKER role and redirect the crowd!', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('walker', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'walker', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('walker', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.walkers = [];
        this.saved = 0;
        this.lost = 0;
        this.manual = false;

        //  Pre-seed a marching line of walkers so scene is lively immediately on frame 1
        [ 280, 360, 445, 535 ].forEach((x) => this.spawnWalker(x, 405));

        //  Auto-demo turns the lead walker into a Blocker at 260ms so others redirect safely by ~750ms
        this.time.delayedCall(260, () =>
        {
            if (!this.manual && this.walkers.length >= 4)
            {
                this.assignRole(this.walkers[3], 'BLOCKER');
            }
        });

        this.time.addEvent({
            delay: 1450,
            loop: true,
            callback: () =>
            {
                if (this.walkers.length < 7) this.spawnWalker(this.spawnX, 190);
            }
        });

        this.setRole('BLOCKER');
        this.refreshHud();
    }

    makeBtn (x, y, label, color, cb)
    {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#' + color.toString(16).padStart(6, '0'),
            padding: { x: 11, y: 6 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(20);
        btn.on('pointerdown', cb);
        return btn;
    }

    setRole (role)
    {
        this.activeRole = role;
        this.btnBlocker.setAlpha(role === 'BLOCKER' ? 1 : 0.55);
        this.btnRelease.setAlpha(role === 'RELEASE' ? 1 : 0.55);
    }

    spawnWalker (x, y)
    {
        const spr = this.add.sprite(x, y, 'walker', 4)
            .setScale(1.1)
            .setInteractive({ useHandCursor: true })
            .setDepth(8);

        const badge = this.add.text(x, y - 34, '', {
            fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold',
            color: '#fef08a', backgroundColor: '#991b1bdd', padding: { x: 4, y: 1 }
        }).setOrigin(0.5).setVisible(false).setDepth(12);

        const w = { spr, badge, dir: 1, role: 'WALK', vy: 0 };
        spr.on('pointerdown', () =>
        {
            this.manual = true;
            this.assignRole(w, this.activeRole);
        });
        this.walkers.push(w);
        return w;
    }

    assignRole (w, role)
    {
        if (role === 'BLOCKER')
        {
            w.role = 'BLOCKER';
            w.spr.setTint(0xf87171);
            w.spr.anims.play('dude-turn');
            w.badge.setText('BLOCK').setVisible(true);
            this.burst.explode(14, w.spr.x, w.spr.y);
        }
        else
        {
            w.role = 'WALK';
            w.spr.clearTint();
            w.badge.setVisible(false);
        }
        this.refreshHud();
    }

    refreshHud ()
    {
        const blockers = this.walkers.filter((w) => w.role === 'BLOCKER').length;
        this.hudText.setText(`SAVED: ${this.saved}   |   BLOCKERS: ${blockers}   |   LOST: ${this.lost}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.saw.rotation += dt * 4.5;
        this.exitStar.rotation += dt * 1.4;

        const g = this.roleGfx;
        g.clear();

        const blockers = this.walkers.filter((w) => w.role === 'BLOCKER');
        for (const b of blockers)
        {
            b.badge.setPosition(b.spr.x, b.spr.y - 44);
            //  Draw outstretched red blocker stop-bar & pulsing aura
            g.lineStyle(4, 0xf87171, 0.9);
            g.lineBetween(b.spr.x - 24, b.spr.y - 2, b.spr.x + 24, b.spr.y - 2);
            g.lineStyle(2, 0xfef08a, 0.45 + Math.sin(time * 0.01) * 0.35);
            g.strokeCircle(b.spr.x, b.spr.y, 26);
        }

        for (let i = this.walkers.length - 1; i >= 0; i--)
        {
            const w = this.walkers[i];
            if (w.spr.y < 405)
            {
                w.vy += 580 * dt;
                w.spr.y = Math.min(405, w.spr.y + w.vy * dt);
                w.spr.anims.play('dude-turn');
                continue;
            }
            if (w.role === 'BLOCKER')
            {
                w.spr.anims.play('dude-turn');
                continue;
            }

            w.spr.x += w.dir * 86 * dt;

            //  Turn around whenever meeting a Blocker
            for (const b of blockers)
            {
                if (Math.abs(w.spr.x - b.spr.x) < 28)
                {
                    w.dir = w.spr.x < b.spr.x ? -1 : 1;
                    w.spr.x = b.spr.x + w.dir * 29;
                }
            }

            w.spr.anims.play(w.dir < 0 ? 'dude-left' : 'dude-right', true);

            //  Reached safe Exit portal
            if (w.spr.x <= this.exitX + 18)
            {
                this.saved++;
                this.burst.explode(14, this.exitX, 390);
                w.spr.destroy();
                w.badge.destroy();
                this.walkers.splice(i, 1);
                this.refreshHud();
                continue;
            }

            //  Hit spinning saw hazard
            if (w.spr.x >= this.sawX - 30)
            {
                this.lost++;
                this.burst.explode(14, this.sawX, 405);
                w.spr.destroy();
                w.badge.destroy();
                this.walkers.splice(i, 1);
                this.refreshHud();
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#111524',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
