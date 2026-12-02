class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('baddie', 'assets/sprites/space-baddie.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'stars');

        //  Title
        this.add.text(400, 24, 'Alternating Players', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Separate persistent state for Player 1 and Player 2
        this.players = [
            { name: 'PLAYER 1', tag: '1UP', color: 0xfbbf24, hex: '#fbbf24', score: 1450, lives: 3, wave: this.makeWave() },
            { name: 'PLAYER 2', tag: '2UP', color: 0x38bdf8, hex: '#38bdf8', score: 850, lives: 2, wave: this.makeWave() }
        ];
        //  Give P2 a slightly different wave state so switching visibly restores each player's own board
        this.players[1].wave[0].alive = false;
        this.players[1].wave[4].alive = false;

        this.activeIdx = 0;
        this.autoDemo = true;
        this.inTransition = false;
        this.turnTimer = 0;
        this.fireTimer = 0;
        this.bullets = [];

        //  Arcade 1UP / 2UP Score & Lives Panels
        this.hudPanels = [];
        const xs = [ 170, 630 ];
        this.players.forEach((p, idx) =>
        {
            const box = this.add.rectangle(xs[idx], 86, 260, 70, 0x0b1120, 0.92).setStrokeStyle(2, p.color);
            const tag = this.add.bitmapText(xs[idx] - 114, 62, 'atari', p.tag, 18).setTint(p.color);
            const score = this.add.bitmapText(xs[idx] - 32, 62, 'atari', String(p.score).padStart(5, '0'), 18).setTint(0xffffff);
            const status = this.add.text(xs[idx] + 114, 102, idx === 0 ? 'PLAYING' : 'WAITING', {
                font: 'bold 12px Arial',
                fill: p.hex
            }).setOrigin(1, 0.5);

            const hearts = [];
            for (let h = 0; h < 3; h++)
            {
                hearts.push(this.add.image(xs[idx] - 102 + h * 26, 102, 'heart').setDisplaySize(20, 18).setTint(p.color));
            }
            this.hudPanels.push({ box, tag, score, status, hearts });
        });

        //  Swap Turn / Lose Life Button
        const swapBtn = this.add.rectangle(400, 86, 154, 42, 0x1e293b)
            .setStrokeStyle(2, 0xf43f5e)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 86, 'SWAP TURN (TAB)', { font: 'bold 13px Arial', fill: '#fecdd3' }).setOrigin(0.5);
        swapBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.switchTurn(true);
        });

        //  Playfield border
        this.add.rectangle(400, 336, 720, 392, 0x090d1a, 0.55).setStrokeStyle(2, 0x1e3a5f);

        //  Invader sprites rebuilt per player wave
        this.invaderSprites = [];
        this.ship = this.add.image(400, 488, 'ship').setScale(0.9);
        this.shipLabel = this.add.text(400, 518, '1UP TURN', { font: 'bold 12px Arial', fill: '#fbbf24' }).setOrigin(0.5);

        //  Handoff Banner (center overlay)
        this.bannerBg = this.add.rectangle(400, 320, 380, 74, 0x0f172a, 0.94).setStrokeStyle(3, 0xfbbf24).setVisible(false);
        this.bannerTxt = this.add.bitmapText(400, 320, 'atari', 'PLAYER 1 READY', 20).setOrigin(0.5).setVisible(false);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 60, max: 170 },
            lifespan: 340,
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.tabKey = this.input.keyboard.addKey('TAB');

        this.loadActiveWave();
        this.refreshHud();

        //  Pre-seed a player shot mid-flight
        this.fireBullet(this.ship.x, 380);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'LEFT / RIGHT Move  |  SPACE Shoot  |  TAB or Click Button to Alternate Players (Own Lives & Wave)', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    makeWave ()
    {
        const list = [];
        for (let r = 0; r < 3; r++)
        {
            for (let c = 0; c < 7; c++)
            {
                list.push({ col: c, row: r, alive: true, isUfo: r === 0 });
            }
        }
        return list;
    }

    loadActiveWave ()
    {
        for (const sp of this.invaderSprites)
        {
            sp.destroy();
        }
        this.invaderSprites = [];

        const p = this.players[this.activeIdx];
        this.ship.setTint(p.color);
        this.shipLabel.setText(`${p.tag} ACTIVE`).setColor(p.hex);

        for (const item of p.wave)
        {
            const x = 160 + item.col * 80;
            const y = 186 + item.row * 52;
            const key = item.isUfo ? 'ufo' : 'baddie';
            const sp = this.add.image(x, y, key).setScale(item.isUfo ? 1.8 : 2.3).setVisible(item.alive);
            sp.setTint(item.isUfo ? 0xf43f5e : (this.activeIdx === 0 ? 0xfde047 : 0x67e8f9));
            sp.waveItem = item;
            sp.baseX = x;
            this.invaderSprites.push(sp);
        }
    }

    refreshHud ()
    {
        this.players.forEach((p, idx) =>
        {
            const h = this.hudPanels[idx];
            const active = idx === this.activeIdx;
            h.box.setAlpha(active ? 1 : 0.45).setStrokeStyle(active ? 3 : 1, active ? p.color : 0x475569);
            h.tag.setAlpha(active ? 1 : 0.45);
            h.score.setText(String(p.score).padStart(5, '0')).setAlpha(active ? 1 : 0.45);
            h.status.setText(active ? '▶ ACTIVE' : 'WAITING').setColor(active ? p.hex : '#64748b');
            h.hearts.forEach((heart, i) => heart.setAlpha(i < p.lives ? (active ? 1 : 0.45) : 0.12));
        });
    }

    switchTurn (loseLife)
    {
        if (this.inTransition)
        {
            return;
        }
        const cur = this.players[this.activeIdx];
        if (loseLife)
        {
            cur.lives = cur.lives > 1 ? cur.lives - 1 : 3;
            this.sparks.explode(18, this.ship.x, this.ship.y);
        }

        this.activeIdx = 1 - this.activeIdx;
        const next = this.players[this.activeIdx];
        this.inTransition = true;
        this.turnTimer = 0;

        this.refreshHud();
        this.loadActiveWave();
        this.bannerBg.setStrokeStyle(3, next.color).setVisible(true);
        this.bannerTxt.setText(`${next.name} READY!`).setTint(next.color).setVisible(true);

        this.time.delayedCall(900, () =>
        {
            this.bannerBg.setVisible(false);
            this.bannerTxt.setVisible(false);
            this.inTransition = false;
        });
    }

    fireBullet (x, y)
    {
        const p = this.players[this.activeIdx];
        const b = this.add.image(x, y, 'orb').setScale(0.8).setTint(p.color);
        this.bullets.push(b);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const t = time / 1000;
        this.bg.tilePositionY -= 20 * dt;

        if (Phaser.Input.Keyboard.JustDown(this.tabKey))
        {
            this.autoDemo = false;
            this.switchTurn(true);
        }

        //  March active player's invader formation
        const sway = Math.sin(t * 1.9) * 34;
        for (const sp of this.invaderSprites)
        {
            sp.x = sp.baseX + sway;
        }

        if (this.inTransition)
        {
            return;
        }

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.space.isDown)
        {
            this.autoDemo = false;
        }

        if (this.autoDemo)
        {
            this.ship.x = 400 + Math.sin(t * 2.3) * 230;
            this.turnTimer += delta;
            if (this.turnTimer > 3800)
            {
                this.switchTurn(true);
            }
        }
        else
        {
            if (this.cursors.left.isDown) this.ship.x -= 300 * dt;
            if (this.cursors.right.isDown) this.ship.x += 300 * dt;
        }
        this.ship.x = Phaser.Math.Clamp(this.ship.x, 86, 714);
        this.shipLabel.setPosition(this.ship.x, 518);

        this.fireTimer += delta;
        if ((this.autoDemo || this.cursors.space.isDown) && this.fireTimer > 380)
        {
            this.fireTimer = 0;
            this.fireBullet(this.ship.x, this.ship.y - 26);
        }

        const p = this.players[this.activeIdx];
        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.y -= 440 * dt;

            let hit = false;
            for (const sp of this.invaderSprites)
            {
                if (sp.visible && Phaser.Math.Distance.Between(b.x, b.y, sp.x, sp.y) < 26)
                {
                    sp.setVisible(false);
                    sp.waveItem.alive = false;
                    p.score += sp.waveItem.isUfo ? 200 : 100;
                    this.sparks.explode(10, sp.x, sp.y);
                    this.refreshHud();
                    hit = true;
                    break;
                }
            }

            if (hit || b.y < 145)
            {
                b.destroy();
                this.bullets.splice(i, 1);
            }
        }

        if (p.wave.every((w) => !w.alive))
        {
            p.wave = this.makeWave();
            this.loadActiveWave();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
