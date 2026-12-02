class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.tileSprite(400, 434, 800, 307, 'mountains').setOrigin(0.5, 1).setTint(0x334155);

        //  Dark graveyard stone floor
        this.groundY = 432;
        this.add.rectangle(400, 516, 800, 168, 0x0f172a, 0.96);
        this.add.rectangle(400, this.groundY, 800, 5, 0x475569);

        //  Title
        this.add.text(400, 26, 'Corpse Run', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top HUD: Carried Souls vs Dropped Corpse Souls
        this.add.rectangle(400, 86, 650, 54, 0x0f172a, 0.88).setStrokeStyle(2, 0xf59e0b, 0.7);
        this.carriedText = this.add.text(225, 86, 'CARRIED SOULS: 0', {
            font: 'bold 18px Courier',
            fill: '#94a3b8'
        }).setOrigin(0.5);
        this.droppedText = this.add.text(565, 86, 'DROPPED AT CORPSE: 850 ★', {
            font: 'bold 18px Courier',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Animations
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 14,
            repeat: -1
        });

        //  Spawn Shrine / Bonfire on left (x = 92)
        this.shrineX = 92;
        const shrineGfx = this.add.graphics();
        shrineGfx.fillStyle(0x475569, 1);
        shrineGfx.fillRoundedRect(64, this.groundY - 94, 56, 94, { tl: 26, tr: 26, bl: 0, br: 0 });
        shrineGfx.lineStyle(2, 0x38bdf8, 0.9);
        shrineGfx.strokeRoundedRect(64, this.groundY - 94, 56, 94, { tl: 26, tr: 26, bl: 0, br: 0 });
        shrineGfx.fillStyle(0x38bdf8, 0.35);
        shrineGfx.fillCircle(92, this.groundY - 52, 16);
        this.add.text(92, this.groundY - 114, 'RESPAWN\nSHRINE', {
            font: 'bold 12px Arial',
            fill: '#7dd3fc',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Beacon & dotted recovery guide graphics
        this.beaconGfx = this.add.graphics();

        //  Dropped Corpse Soul Pile container (glowing loot bag / spirit crystal)
        this.corpseX = 648;
        this.corpseContainer = this.add.container(this.corpseX, this.groundY - 22);
        const soulGem = this.add.image(0, 0, 'diamond').setScale(1.35).setTint(0xfde047);
        this.corpseLabel = this.add.text(0, -76, 'DROPPED LOOT\n850 SOULS', {
            font: 'bold 14px Arial',
            fill: '#fde047',
            align: 'center',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.corpseContainer.add([ soulGem, this.corpseLabel ]);
        this.tweens.add({ targets: soulGem, y: -8, duration: 750, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Rising golden soul embers at the corpse
        this.corpseEmitter = this.add.particles(this.corpseX, this.groundY - 12, 'flares', {
            frame: [ 'yellow', 'white' ],
            x: { min: -22, max: 22 },
            speedY: { min: -75, max: -25 },
            lifespan: 950,
            scale: { start: 0.32, end: 0 },
            frequency: 95,
            blendMode: 'ADD'
        });

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 90, max: 260 },
            lifespan: 600,
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Patrolling Ghost guardian standing between the shrine and your corpse
        this.ghost = this.add.image(435, this.groundY - 22, 'monsters', 'ghost').setOrigin(0.5, 1).setScale(0.72).setFlipX(true).setTint(0xbae6fd);
        this.ghostDir = -1;

        //  Hero Knight starting the corpse run from the shrine!
        this.knight = this.add.sprite(165, this.groundY, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.5);
        this.knight.play('run');
        this.vy = 0;
        this.onGround = true;

        //  Interactive Drop / Simulate Death button
        const dieBtn = this.add.rectangle(400, 492, 235, 36, 0x7c2d12, 0.92)
            .setStrokeStyle(2, 0xf97316)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 492, 'SIMULATE DEATH HERE (D)', { font: 'bold 13px Arial', fill: '#ffedd5' }).setOrigin(0.5);
        dieBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.dieAndDropSouls();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyD = this.input.keyboard.addKey('D');
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS + SPACE to reach your glowing Corpse & recover lost Souls  |  Dying again before recovery wipes them!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.carriedSouls = 0;
        this.droppedSouls = 850;
        this.hasCorpse = true;
        this.invulnTimer = 0;
        this.autoDemo = true;
        this.refreshHUD();
    }

    refreshHUD ()
    {
        this.carriedText
            .setText(`CARRIED SOULS: ${this.carriedSouls}`)
            .setColor(this.carriedSouls > 0 ? '#4ade80' : '#94a3b8');
        this.droppedText
            .setText(this.hasCorpse ? `DROPPED AT CORPSE: ${this.droppedSouls} ★` : 'NO CORPSE — ALL SOULS SAFE')
            .setColor(this.hasCorpse ? '#fde047' : '#38bdf8');
    }

    dieAndDropSouls ()
    {
        const lostOld = this.hasCorpse ? this.droppedSouls : 0;
        const dropAmount = this.carriedSouls > 0 ? this.carriedSouls : 850;
        const deathX = Phaser.Math.Clamp(this.knight.x, 260, 690);

        this.cameras.main.shake(150, 0.008);
        this.burst.explode(20, deathX, this.groundY - 40);

        //  Move corpse beacon to new death site (any uncollected old corpse is permanently lost!)
        this.corpseX = deathX;
        this.droppedSouls = dropAmount;
        this.carriedSouls = 0;
        this.hasCorpse = true;
        this.corpseContainer.setPosition(this.corpseX, this.groundY - 22).setVisible(true);
        this.corpseLabel.setText(`DROPPED LOOT\n${this.droppedSouls} SOULS`);
        this.corpseEmitter.setPosition(this.corpseX, this.groundY - 12);
        this.corpseEmitter.emitting = true;

        const msg = lostOld > 0 ? `YOU DIED! OLD ${lostOld} SOULS LOST!` : `YOU DIED — ${dropAmount} SOULS DROPPED!`;
        const pop = this.add.text(400, 160, msg, {
            font: 'bold 22px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 125, alpha: 0, duration: 1200, onComplete: () => pop.destroy() });

        //  Respawn player empty-handed back at the Shrine
        this.knight.setPosition(this.shrineX + 26, this.groundY);
        this.vy = 0;
        this.onGround = true;
        this.invulnTimer = 1100;
        this.tweens.add({ targets: this.knight, alpha: { from: 0.3, to: 1 }, duration: 100, repeat: 4, yoyo: true });
        this.refreshHUD();
    }

    recoverCorpse ()
    {
        const recovered = this.droppedSouls;
        this.carriedSouls += recovered;
        this.droppedSouls = 0;
        this.hasCorpse = false;
        this.corpseContainer.setVisible(false);
        this.corpseEmitter.emitting = false;
        this.burst.explode(30, this.corpseX, this.groundY - 30);

        const pop = this.add.text(this.corpseX, this.groundY - 105, `+${recovered} SOULS RECOVERED!`, {
            font: 'bold 22px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 50, alpha: 0, duration: 1100, onComplete: () => pop.destroy() });

        this.refreshHUD();

        if (this.autoDemo)
        {
            this.time.delayedCall(1400, () =>
            {
                if (this.autoDemo)
                {
                    this.knight.x = 648;
                    this.dieAndDropSouls();
                }
            });
        }
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.keyD))
        {
            this.autoDemo = false;
            this.dieAndDropSouls();
            return;
        }

        const dt = delta / 1000;
        if (this.invulnTimer > 0)
        {
            this.invulnTimer = Math.max(0, this.invulnTimer - delta);
        }

        //  Patrol ghost hazard
        this.ghost.x += this.ghostDir * 72 * dt;
        this.ghost.y = this.groundY - 14 + Math.sin(time * 0.005) * 10;
        if (this.ghost.x < 330)
        {
            this.ghostDir = 1;
            this.ghost.setFlipX(false);
        }
        else if (this.ghost.x > 525)
        {
            this.ghostDir = -1;
            this.ghost.setFlipX(true);
        }

        //  Movement (auto-demo runs back to reclaim corpse and leaps over the ghost)
        let move = 0;
        if (this.autoDemo)
        {
            if (this.hasCorpse)
            {
                move = 1;
                if (this.onGround && Math.abs(this.knight.x - this.ghost.x) < 105 && this.knight.x < this.ghost.x)
                {
                    this.vy = -560;
                    this.onGround = false;
                }
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                move = -1;
            }
            else if (this.cursors.right.isDown)
            {
                move = 1;
            }
            if ((this.cursors.up.isDown || this.cursors.space.isDown) && this.onGround)
            {
                this.vy = -560;
                this.onGround = false;
            }
        }

        if (move !== 0)
        {
            this.knight.x = Phaser.Math.Clamp(this.knight.x + move * 235 * dt, 70, 745);
            this.knight.setFlipX(move < 0);
            this.knight.play('run', true);
        }
        else
        {
            this.knight.play('idle', true);
        }

        if (!this.onGround)
        {
            this.vy += 1400 * dt;
            this.knight.y += this.vy * dt;
            if (this.knight.y >= this.groundY)
            {
                this.knight.y = this.groundY;
                this.vy = 0;
                this.onGround = true;
            }
        }

        //  Draw vertical spirit beacon & dotted path toward corpse
        this.beaconGfx.clear();
        if (this.hasCorpse)
        {
            const pulse = 0.25 + Math.sin(time * 0.008) * 0.12;
            this.beaconGfx.fillStyle(0xfacc15, pulse);
            this.beaconGfx.fillRect(this.corpseX - 16, 130, 32, this.groundY - 130);
            this.beaconGfx.fillStyle(0xfef08a, pulse + 0.15);
            this.beaconGfx.fillRect(this.corpseX - 5, 130, 10, this.groundY - 130);

            //  Subtle golden breadcrumbs leading from hero toward dropped corpse
            this.beaconGfx.fillStyle(0xfde047, 0.55);
            for (let gx = this.knight.x + 36; gx < this.corpseX - 30; gx += 26)
            {
                this.beaconGfx.fillCircle(gx, this.groundY - 8, 3);
            }
        }

        //  Touch corpse to reclaim dropped souls!
        if (this.hasCorpse && Math.abs(this.knight.x - this.corpseX) < 38)
        {
            this.recoverCorpse();
        }

        //  Collision with ghost kills player
        if (!this.autoDemo && this.invulnTimer <= 0 && Math.abs(this.knight.x - this.ghost.x) < 38 && this.knight.y > this.groundY - 65)
        {
            this.dieAndDropSouls();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
