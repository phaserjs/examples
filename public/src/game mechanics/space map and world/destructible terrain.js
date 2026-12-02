class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('ball', 'assets/sprites/red_ball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        //  Solid pixel bitmap mask (800 x 600) paired with Phaser 4 RenderTexture terrain
        this.mask = new Uint8Array(800 * 600);
        this.terrainRT = this.add.renderTexture(0, 0, 800, 600).setOrigin(0, 0).setDepth(3);

        //  Circular crater brush for RenderTexture.erase()
        this.craterRadius = 46;
        const brush = this.make.graphics({ add: false });
        brush.fillStyle(0xffffff, 1);
        brush.fillCircle(this.craterRadius, this.craterRadius, this.craterRadius);
        brush.generateTexture('crater-brush', this.craterRadius * 2, this.craterRadius * 2);
        brush.destroy();

        this.arcGfx = this.add.graphics().setDepth(6);
        this.boom = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 60, max: 240 },
            scale: { start: 0.65, end: 0 },
            lifespan: 540,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.hero = this.add.sprite(110, 315, 'player', 4).setScale(1.25).setDepth(8);
        this.heroVy = 0;
        this.heroAimTimer = 0;
        this.props = [];
        this.shells = [];
        this.cratersCount = 0;
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('A,D');

        //  Header, Reset button & Footer
        this.add.text(400, 26, 'Destructible Terrain', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#102236',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.hudText = this.add.text(400, 62, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd166',
            backgroundColor: '#0e1726dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(20);

        const resetBtn = this.add.text(772, 26, 'Rebuild Hills', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#15803d',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerdown', (ptr, lx, ly, ev) =>
        {
            ev.stopPropagation();
            this.buildTerrain();
        });

        this.add.text(400, 572, 'Click anywhere on the hills (or press Space) to fire explosive shells and carve craters!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.manual = false;
        this.input.on('pointerdown', (ptr) =>
        {
            if (ptr.y < 52) return;
            this.manual = true;
            this.fireShell(ptr.x, ptr.y);
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.fireShell(Phaser.Math.Between(310, 680), 360);
        });

        this.buildTerrain();

        //  Pre-carve one crater right into the hillside & launch a shell that impacts around ~650ms!
        this.carveCrater(355, this.hillY(355) + 12, this.craterRadius, false);
        this.fireShell(520, this.hillY(520) + 10);

        this.demoTargets = [ 635, 340, 480, 585 ];
        this.demoIdx = 0;
        this.time.addEvent({
            delay: 1900,
            loop: true,
            callback: () =>
            {
                if (this.manual) return;
                if (this.cratersCount >= 6)
                {
                    this.buildTerrain();
                }
                const tx = this.demoTargets[this.demoIdx];
                this.demoIdx = (this.demoIdx + 1) % this.demoTargets.length;
                this.fireShell(tx, 365);
            }
        });
    }

    hillY (x)
    {
        return Math.round(355 + Math.sin(x * 0.011) * 42 + Math.cos(x * 0.025) * 18);
    }

    buildTerrain ()
    {
        this.mask.fill(0);
        this.cratersCount = 0;

        const g = this.make.graphics({ add: false });
        for (let x = 0; x < 800; x += 2)
        {
            const top = this.hillY(x);
            g.fillStyle(0x4d331f, 1);
            g.fillRect(x, top + 46, 2, 600 - top - 46);
            g.fillStyle(0x7c4f2b, 1);
            g.fillRect(x, top + 12, 2, 36);
            g.fillStyle(0x4ade80, 1);
            g.fillRect(x, top, 2, 13);

            for (let y = top; y < 600; y++)
            {
                this.mask[y * 800 + x] = 1;
                this.mask[y * 800 + x + 1] = 1;
            }
        }

        this.terrainRT.clear().draw(g, 0, 0).render();
        g.destroy();

        //  Clear any shells still in flight
        for (const s of this.shells) s.sprite.destroy();
        this.shells = [];

        //  Reset props resting on the terrain hills
        for (const p of this.props) p.sprite.destroy();
        this.props = [];
        for (const cfg of [
            { x: 355, key: 'crate', scale: 1.0 },
            { x: 475, key: 'slime', scale: 0.9 },
            { x: 555, key: 'crate', scale: 1.0 },
            { x: 645, key: 'slime', scale: 0.9 }
        ])
        {
            const y = this.hillY(cfg.x) - 16;
            const sprite = this.add.image(cfg.x, y, cfg.key).setScale(cfg.scale).setDepth(7);
            this.props.push({ sprite, vy: 0 });
        }

        this.hero.setPosition(110, this.hillY(110) - 28);
        this.hero.anims.play('dude-turn', true);
        this.heroVy = 0;
        this.heroAimTimer = 0;
        this.hudText.setText('CRATERS CARVED: 0  |  CLICK HILLS TO BLAST');
    }

    isSolid (x, y)
    {
        const ix = Math.round(x);
        const iy = Math.round(y);
        if (ix < 0 || ix >= 800 || iy < 0) return false;
        if (iy >= 600) return true;
        return this.mask[iy * 800 + ix] === 1;
    }

    carveCrater (cx, cy, radius, fx)
    {
        const r2 = radius * radius;
        const minX = Math.max(0, Math.floor(cx - radius));
        const maxX = Math.min(799, Math.ceil(cx + radius));
        const minY = Math.max(0, Math.floor(cy - radius));
        const maxY = Math.min(599, Math.ceil(cy + radius));

        for (let y = minY; y <= maxY; y++)
        {
            const dy = y - cy;
            for (let x = minX; x <= maxX; x++)
            {
                const dx = x - cx;
                if (dx * dx + dy * dy <= r2) this.mask[y * 800 + x] = 0;
            }
        }

        //  Erase circular crater centered at (cx, cy) on RenderTexture & commit with .render()!
        this.terrainRT.erase('crater-brush', cx, cy).render();
        this.cratersCount++;
        this.hudText.setText(`CRATERS CARVED: ${this.cratersCount}  |  RENDER TEXTURE ERASED`);

        if (fx)
        {
            this.boom.explode(26, cx, cy);
            this.cameras.main.shake(150, 0.006);
        }
    }

    fireShell (targetX, targetY)
    {
        const dir = targetX < this.hero.x ? -1 : 1;
        const sx = this.hero.x + dir * 18;
        const sy = this.hero.y - 12;
        const flight = 0.62;
        const grav = 680;
        const vx = (targetX - sx) / flight;
        const vy = (targetY - sy - 0.5 * grav * flight * flight) / flight;

        this.hero.anims.play(dir < 0 ? 'dude-left' : 'dude-right', true);
        this.heroAimTimer = 320;

        const sprite = this.add.image(sx, sy, 'ball').setScale(1.1).setDepth(10);
        this.shells.push({ sprite, x: sx, y: sy, vx, vy, grav, trail: [ { x: sx, y: sy } ] });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const ag = this.arcGfx;
        ag.clear();

        //  Optional horizontal walking along the hills & craters
        let moveDir = 0;
        if (this.cursors.left.isDown || this.wasd.A.isDown) moveDir = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) moveDir = 1;

        if (moveDir !== 0)
        {
            this.manual = true;
            this.heroAimTimer = 0;
            const nx = Phaser.Math.Clamp(this.hero.x + moveDir * 150 * dt, 24, 776);
            let climbed = false;
            for (let lift = 0; lift <= 12; lift++)
            {
                if (!this.isSolid(nx, this.hero.y + 26 - lift))
                {
                    this.hero.x = nx;
                    this.hero.y -= lift;
                    climbed = true;
                    break;
                }
            }
            if (climbed)
            {
                this.hero.anims.play(moveDir < 0 ? 'dude-left' : 'dude-right', true);
            }
            else
            {
                this.hero.anims.play('dude-turn', true);
            }
        }
        else if (this.heroAimTimer > 0)
        {
            this.heroAimTimer -= delta;
            if (this.heroAimTimer <= 0)
            {
                this.hero.anims.play('dude-turn', true);
            }
        }
        else
        {
            this.hero.anims.play('dude-turn', true);
        }

        //  Hero drops naturally if the terrain beneath is blasted away
        if (!this.isSolid(this.hero.x, this.hero.y + 28))
        {
            this.heroVy += 600 * dt;
            this.hero.y = Math.min(570, this.hero.y + this.heroVy * dt);
        }
        else
        {
            this.heroVy = 0;
        }

        //  Update flying artillery shells & check pixel-accurate terrain impact
        for (let i = this.shells.length - 1; i >= 0; i--)
        {
            const s = this.shells[i];
            s.vy += s.grav * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.sprite.setPosition(s.x, s.y);
            s.trail.push({ x: s.x, y: s.y });

            ag.lineStyle(2.5, 0xfef08a, 0.75);
            for (let j = 1; j < s.trail.length; j += 2)
            {
                ag.lineBetween(s.trail[j - 1].x, s.trail[j - 1].y, s.trail[j].x, s.trail[j].y);
            }

            if (s.x < 0 || s.x > 800)
            {
                s.sprite.destroy();
                this.shells.splice(i, 1);
            }
            else if (this.isSolid(s.x, s.y) || s.y > 595)
            {
                this.carveCrater(s.x, s.y, this.craterRadius, true);
                s.sprite.destroy();
                this.shells.splice(i, 1);
            }
        }

        //  Props drop naturally into newly blasted craters
        for (const p of this.props)
        {
            const footY = p.sprite.y + 16;
            if (!this.isSolid(p.sprite.x, footY))
            {
                p.vy += 600 * dt;
                p.sprite.y = Math.min(580, p.sprite.y + p.vy * dt);
            }
            else
            {
                p.vy = 0;
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1d3557',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
