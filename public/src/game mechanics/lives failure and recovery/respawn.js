class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('blueBolt', 'assets/sprites/orb-blue.png');
        this.load.image('redBolt', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);

        //  Futuristic multiplayer arena floor
        this.groundY = 432;
        this.add.rectangle(400, 516, 800, 168, 0x0b1120, 0.94);
        this.add.rectangle(400, this.groundY, 800, 4, 0x38bdf8);

        //  Title
        this.add.text(400, 26, 'Respawn', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Match Scoreboard & Respawn Countdown Banner
        this.add.rectangle(400, 88, 660, 62, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8, 0.7);
        this.scoreText = this.add.text(220, 76, 'P1: 2 KILLS  |  BOT: 3 KILLS', {
            font: 'bold 15px Courier',
            fill: '#e2e8f0'
        }).setOrigin(0.5);
        this.statusText = this.add.text(555, 76, 'TELEPORTING TO SPAWN PAD...', {
            font: 'bold 15px Courier',
            fill: '#38bdf8'
        }).setOrigin(0.5);
        this.respawnBarGfx = this.add.graphics();

        //  Glowing Blue Spawn Pad (left) & Red Bot Spawn Pad (right)
        this.p1SpawnX = 148;
        this.botSpawnX = 652;
        this.drawSpawnPad(this.p1SpawnX, 0x38bdf8, 'P1 SPAWN PAD');
        this.drawSpawnPad(this.botSpawnX, 0xf43f5e, 'BOT SPAWN PAD');

        //  Holographic vertical teleport beam graphics (drawn behind/around materializing player)
        this.beamGfx = this.add.graphics();

        //  Fading Elimination X marker at last death site
        this.deathMarker = this.add.container(505, this.groundY - 46);
        const xMark = this.add.text(0, 0, '✕', {
            font: 'bold 46px Arial',
            fill: '#ef4444',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        const xSub = this.add.text(0, 30, 'ELIMINATED', {
            font: 'bold 12px Courier',
            fill: '#fca5a5',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.deathMarker.add([ xMark, xSub ]);

        //  Fighters: Player 1 (Scout) vs Arena Bot (Assassin)
        this.player = this.add.image(this.p1SpawnX, this.groundY, 'monsters', 'scout').setOrigin(0.5, 1).setScale(0.66);
        this.bot = this.add.image(595, this.groundY, 'monsters', 'assassin').setOrigin(0.5, 1).setScale(0.66).setFlipX(true);

        //  Particles for teleport materialization & elimination sparks
        this.teleSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speedY: { min: -160, max: -50 },
            speedX: { min: -40, max: 40 },
            lifespan: 550,
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.koSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            speed: { min: 100, max: 250 },
            lifespan: 450,
            scale: { start: 0.48, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Buttons
        this.makeBtn(245, 492, 185, 36, 'FIRE PLASMA (SPACE)', 0x0284c7, () =>
        {
            this.autoDemo = false;
            this.firePlayerBolt();
        });
        this.makeBtn(495, 492, 210, 36, 'SIMULATE ELIMINATION (K)', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.eliminatePlayer();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyK = this.input.keyboard.addKey('K');
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.firePlayerBolt();
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'LEFT / RIGHT to Strafe  |  SPACE to Fire at Bot  |  K to test Respawn Delay & Teleporter Materialization', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.p1Kills = 2;
        this.botKills = 3;
        this.bolts = [];
        this.respawnDuration = 2.0;
        this.beamDuration = 1.7;
        this.p1RespawnTimer = 1.65; //  Starts mid-materialization so screenshot captures the blazing cyan teleport beam!
        this.p1State = 'respawning'; //  'alive' | 'waiting' | 'respawning'
        this.botRespawnTimer = 0;
        this.botState = 'alive';
        this.spawnShieldTimer = 0;
        this.fireCooldown = 0;
        this.botFireTimer = 1.5;
        this.autoDemo = true;
        this.demoTimer = 0;

        this.player.setAlpha(0.15);
        this.teleSparks.explode(24, this.p1SpawnX, this.groundY - 40);
    }

    drawSpawnPad (x, color, label)
    {
        const g = this.add.graphics();
        g.fillStyle(0x1e293b, 1);
        g.fillRoundedRect(x - 54, this.groundY - 8, 108, 14, 5);
        g.fillStyle(color, 0.9);
        g.fillRoundedRect(x - 44, this.groundY - 10, 88, 6, 3);
        this.add.text(x, this.groundY + 18, label, {
            font: 'bold 12px Courier',
            fill: color === 0x38bdf8 ? '#7dd3fc' : '#fda4af'
        }).setOrigin(0.5);
    }

    makeBtn (x, y, w, h, label, color, onClick)
    {
        const bg = this.add.rectangle(x, y, w, h, color, 0.9)
            .setStrokeStyle(2, 0xffffff, 0.5)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', onClick);
        return bg;
    }

    eliminatePlayer ()
    {
        if (this.p1State !== 'alive')
        {
            return;
        }
        this.botKills++;
        this.scoreText.setText(`P1: ${this.p1Kills} KILLS  |  BOT: ${this.botKills} KILLS`);
        this.koSparks.explode(22, this.player.x, this.groundY - 52);
        this.cameras.main.shake(120, 0.007);

        this.deathMarker.setPosition(this.player.x, this.groundY - 52).setAlpha(1).setVisible(true);
        this.player.setVisible(false);
        this.p1State = 'waiting';
        this.p1RespawnTimer = this.respawnDuration;
    }

    eliminateBot ()
    {
        if (this.botState !== 'alive')
        {
            return;
        }
        this.p1Kills++;
        this.scoreText.setText(`P1: ${this.p1Kills} KILLS  |  BOT: ${this.botKills} KILLS`);
        this.koSparks.explode(22, this.bot.x, this.groundY - 52);
        this.bot.setVisible(false);
        this.botState = 'waiting';
        this.botRespawnTimer = 1.6;
    }

    firePlayerBolt ()
    {
        if (this.p1State !== 'alive' || this.fireCooldown > 0)
        {
            return;
        }
        this.fireCooldown = 0.35;
        const b = this.add.image(this.player.x + 32, this.groundY - 56, 'blueBolt').setScale(1.35);
        b.setData('from', 'p1').setData('vx', 460);
        this.bolts.push(b);
    }

    fireBotBolt ()
    {
        if (this.botState !== 'alive')
        {
            return;
        }
        const b = this.add.image(this.bot.x - 32, this.groundY - 56, 'redBolt').setScale(1.35);
        b.setData('from', 'bot').setData('vx', -420);
        this.bolts.push(b);
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyK))
        {
            this.autoDemo = false;
            this.eliminatePlayer();
            return;
        }

        const dt = delta / 1000;
        this.fireCooldown = Math.max(0, this.fireCooldown - dt);
        this.spawnShieldTimer = Math.max(0, this.spawnShieldTimer - dt);

        this.beamGfx.clear();

        //  Player 1 Respawn State Machine: waiting (delay penalty) -> respawning (beam materialization) -> alive
        if (this.p1State === 'waiting')
        {
            this.p1RespawnTimer -= dt;
            this.statusText.setText(`RESPAWNING IN ${Math.max(0, this.p1RespawnTimer).toFixed(1)}s...`).setColor('#fbbf24');
            if (this.p1RespawnTimer <= this.beamDuration)
            {
                this.p1State = 'respawning';
                this.player.setPosition(this.p1SpawnX, this.groundY).setVisible(true).setAlpha(0.1);
                this.teleSparks.explode(22, this.p1SpawnX, this.groundY - 40);
            }
        }
        else if (this.p1State === 'respawning')
        {
            this.p1RespawnTimer -= dt;
            const k = Phaser.Math.Clamp(1 - this.p1RespawnTimer / this.beamDuration, 0, 1);
            this.player.setAlpha(0.15 + k * 0.85);
            this.statusText.setText('MATERIALIZING ON SPAWN PAD!').setColor('#38bdf8');

            //  Vertical glowing cyan teleport beam shrinking as hero materializes
            const beamW = 86 * (1 - k * 0.42);
            this.beamGfx.fillStyle(0x0ea5e9, 0.44 * (1 - k * 0.3));
            this.beamGfx.fillRect(this.p1SpawnX - beamW / 2, 130, beamW, this.groundY - 134);
            this.beamGfx.fillStyle(0xe0f2fe, 0.78 * (1 - k * 0.35));
            this.beamGfx.fillRect(this.p1SpawnX - beamW * 0.24, 130, beamW * 0.48, this.groundY - 134);

            if (Math.random() < 0.45)
            {
                this.teleSparks.explode(3, this.p1SpawnX + Phaser.Math.Between(-24, 24), this.groundY - 20);
            }

            if (this.p1RespawnTimer <= 0)
            {
                this.p1State = 'alive';
                this.player.setAlpha(1);
                this.spawnShieldTimer = 1.0;
                this.statusText.setText('BACK IN ACTION! (SPAWN SHIELD)').setColor('#4ade80');
                this.demoTimer = 0;
            }
        }
        else
        {
            //  Active movement
            if (this.autoDemo)
            {
                this.demoTimer += dt;
                this.player.x = Phaser.Math.Linear(this.player.x, 455, 0.032);
                if (this.demoTimer > 1.8)
                {
                    this.eliminatePlayer();
                }
            }
            else
            {
                if (this.cursors.left.isDown)
                {
                    this.player.x = Math.max(95, this.player.x - 250 * dt);
                }
                else if (this.cursors.right.isDown)
                {
                    this.player.x = Math.min(540, this.player.x + 250 * dt);
                }
            }

            //  Subtle spawn protection shield ring
            if (this.spawnShieldTimer > 0)
            {
                this.beamGfx.lineStyle(3, 0x38bdf8, this.spawnShieldTimer * 0.8);
                this.beamGfx.strokeCircle(this.player.x, this.groundY - 56, 56);
            }

            //  Fade out old elimination X marker once player is back in play
            if (this.deathMarker.alpha > 0)
            {
                this.deathMarker.alpha = Math.max(0, this.deathMarker.alpha - dt * 0.65);
            }
        }

        //  Bot Respawn State Machine
        if (this.botState === 'waiting')
        {
            this.botRespawnTimer -= dt;
            const k = Phaser.Math.Clamp(1 - this.botRespawnTimer / 0.6, 0, 1);
            if (this.botRespawnTimer <= 0.6)
            {
                this.bot.setPosition(this.botSpawnX, this.groundY).setVisible(true).setAlpha(k);
                this.beamGfx.fillStyle(0xf43f5e, 0.4 * (1 - k * 0.4));
                this.beamGfx.fillRect(this.botSpawnX - 30, 130, 60, this.groundY - 134);
            }
            if (this.botRespawnTimer <= 0)
            {
                this.botState = 'alive';
                this.bot.setAlpha(1);
            }
        }
        else
        {
            this.bot.x = 595 + Math.sin(time * 0.003) * 32;
            this.botFireTimer -= dt;
            if (this.botFireTimer <= 0)
            {
                this.botFireTimer = 1.65;
                this.fireBotBolt();
            }
        }

        //  Update arena plasma bolts
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x += b.getData('vx') * dt;

            if (b.getData('from') === 'p1' && this.botState === 'alive' && Math.abs(b.x - this.bot.x) < 34)
            {
                b.destroy();
                this.bolts.splice(i, 1);
                this.eliminateBot();
                continue;
            }
            if (b.getData('from') === 'bot' && this.p1State === 'alive' && this.spawnShieldTimer <= 0 && Math.abs(b.x - this.player.x) < 34)
            {
                b.destroy();
                this.bolts.splice(i, 1);
                this.eliminatePlayer();
                continue;
            }
            if (b.x < -20 || b.x > 820)
            {
                b.destroy();
                this.bolts.splice(i, 1);
            }
        }

        //  Draw Respawn Penalty Progress Bar in HUD
        this.respawnBarGfx.clear();
        this.respawnBarGfx.fillStyle(0x1e293b, 1);
        this.respawnBarGfx.fillRoundedRect(410, 96, 290, 10, 4);
        const ratio = this.p1State === 'alive' ? 1 : Phaser.Math.Clamp(1 - this.p1RespawnTimer / this.respawnDuration, 0, 1);
        this.respawnBarGfx.fillStyle(this.p1State === 'alive' ? 0x4ade80 : 0x38bdf8, 1);
        this.respawnBarGfx.fillRoundedRect(412, 98, 286 * ratio, 6, 3);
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
