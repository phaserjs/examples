//  ============================================================================
//  DIGIT DODGE
//  Reimagined in Phaser 4.3 SDF Graphics from the 1983 Atari 400/800 BASIC
//  listing "Digit Dodge" by Paul Bunn, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 60-61.
//
//  Inspired by the iconic 1980s calculator-invaders craze! Cycle your Number
//  Cruncher (0-9 and mystery *) and zap invading digits before they march all
//  the way across the VFD display. Further-right hits score up to 60 pts, and
//  zapping a mystery "*" awards a huge 300-900 point bonus!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        this.gfx = this.add.graphics().setDepth(2);
        this.fxGfx = this.add.graphics().setDepth(8);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('vfdSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(4, 4, 4);
            tex.generateTexture('vfdSpark', 8, 8);
            tex.destroy();
        }

        this.sparkEmitter = this.add.particles(0, 0, 'vfdSpark', {
            speed: { min: 70, max: 240 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.1, end: 0 },
            lifespan: 420,
            tint: [ 0x38f9d7, 0xffe066, 0x60a5fa, 0xffffff ],
            emitting: false
        }).setDepth(14);

        //  VFD screen geometry
        this.screenX = 76;
        this.screenY = 128;
        this.screenW = 648;
        this.screenH = 170;

        this.cruncherX = 148;
        this.slotXs = [ 262, 344, 426, 508, 590, 672 ];
        this.displayY = 212;

        //  Top HUD
        this.add.text(20, 14, 'DIGIT DODGE', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#38f9d7'
        }).setDepth(12);

        this.modeBadge = this.add.text(172, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#06131a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.scoreText = this.add.text(440, 16, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0).setDepth(12);

        this.highText = this.add.text(780, 16, 'HIGH: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(1, 0).setDepth(12);

        //  VFD phosphor text elements (cruncher + 6 advancing invader slots)
        this.cruncherText = this.add.text(this.cruncherX, this.displayY, '0', {
            fontFamily: 'monospace',
            fontSize: '74px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5).setDepth(6);

        this.slotTexts = this.slotXs.map((sx) =>
        {
            return this.add.text(sx, this.displayY, '', {
                fontFamily: 'monospace',
                fontSize: '68px',
                fontStyle: 'bold',
                color: '#38f9d7'
            }).setOrigin(0.5).setDepth(6);
        });

        //  Slot point value labels underneath each VFD column (+10 .. +60)
        for (let i = 0; i < 6; i++)
        {
            this.add.text(this.slotXs[i], 274, `+${(i + 1) * 10}`, {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#38bdf8'
            }).setOrigin(0.5).setDepth(6);
        }

        this.add.text(this.cruncherX, 274, 'AIM', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5).setDepth(6);

        this.popupText = this.add.text(400, 152, '', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5).setDepth(9).setAlpha(0);

        this.bannerText = this.add.text(400, 200, '', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#ff4d6d',
            stroke: '#06131a',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 248, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#06131a',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        //  Interactive arcade deck buttons (Z/X cycle, FIRE trigger, plus 0-9/* direct keys!)
        this.deckButtons = [];
        this.createDeckButton(166, 386, 120, 52, '◀ PREV (Z)', () => this.cycleCruncher(-1), 0x1e293b, '#e2e8f0');
        this.createDeckButton(306, 386, 120, 52, 'NEXT (X) ▶', () => this.cycleCruncher(1), 0x1e293b, '#e2e8f0');
        this.createDeckButton(564, 386, 224, 56, 'FIRE BEAM (SPACE / .)', () => this.handleFirePress(), 0xef4444, '#ffffff');

        //  Direct tactile 0-9 + * keypad row along lower console deck
        const symbols = [ '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '*' ];

        for (let i = 0; i < symbols.length; i++)
        {
            const sym = symbols[i];
            const bx = 115 + i * 57;
            const by = 478;
            this.createDeckButton(bx, by, 48, 42, sym, () =>
            {
                if (this.autoDemo)
                {
                    this.startGame(false);
                }

                if (!this.invaded)
                {
                    this.cruncherIndex = i;
                    this.refreshDisplay();
                }
            }, (sym === '*') ? 0x3b2f10 : 0x162236, (sym === '*') ? '#ffe066' : '#38f9d7');
        }

        this.add.text(400, 574, 'Z / X or ARROWS or 0-9: Select Digit   |   SPACE / . / CLICK FIRE: Crunch   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Keyboard controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('Z,X,W,S,A,D,SPACE,ENTER,PERIOD,R');

        this.keys.Z.on('down', () => this.cycleCruncher(-1));
        this.keys.A.on('down', () => this.cycleCruncher(-1));
        this.cursors.left.on('down', () => this.cycleCruncher(-1));
        this.cursors.down.on('down', () => this.cycleCruncher(-1));
        this.keys.S.on('down', () => this.cycleCruncher(-1));

        this.keys.X.on('down', () => this.cycleCruncher(1));
        this.keys.D.on('down', () => this.cycleCruncher(1));
        this.cursors.right.on('down', () => this.cycleCruncher(1));
        this.cursors.up.on('down', () => this.cycleCruncher(1));
        this.keys.W.on('down', () => this.cycleCruncher(1));

        this.keys.SPACE.on('down', () => this.handleFirePress());
        this.keys.PERIOD.on('down', () => this.handleFirePress());
        this.keys.ENTER.on('down', () => this.handleFirePress());
        this.keys.R.on('down', () => this.startGame(false));

        this.input.keyboard.on('keydown', (event) =>
        {
            if (event.key >= '0' && event.key <= '9')
            {
                if (this.autoDemo)
                {
                    this.startGame(false);
                }

                if (!this.invaded)
                {
                    this.cruncherIndex = parseInt(event.key, 10);
                    this.refreshDisplay();
                }
            }
            else if (event.key === '*')
            {
                if (this.autoDemo)
                {
                    this.startGame(false);
                }

                if (!this.invaded)
                {
                    this.cruncherIndex = 10;
                    this.refreshDisplay();
                }
            }
        });

        this.highScore = 0;
        this.symbols = symbols;
        this.startGame(true);
    }

    createDeckButton (x, y, w, h, label, callback, fill, textColor)
    {
        const bg = this.add.rectangle(x, y, w, h, fill, 0.95)
            .setStrokeStyle(2, 0x38bdf8, 0.55)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        const text = this.add.text(x, y, label, {
            fontFamily: 'monospace',
            fontSize: (w > 100) ? '15px' : '18px',
            fontStyle: 'bold',
            color: textColor
        }).setOrigin(0.5).setDepth(13);

        bg.on('pointerdown', () =>
        {
            this.tweens.add({
                targets: [ bg, text ],
                scaleX: 0.94,
                scaleY: 0.94,
                duration: 60,
                yoyo: true
            });
            callback();
        });

        this.deckButtons.push({ bg, text });
    }

    startGame (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.invaded = false;
        this.score = 0;
        this.cruncherIndex = 0;

        //  6 invader slots (index 0 = leftmost danger slot, index 5 = rightmost)
        this.slots = [ '', '', '', '', '', '' ];
        this.spawnInterval = 1.25;
        this.spawnTimer = 0.55;
        this.beamTimer = 0;
        this.beamTargetX = this.slotXs[5];
        this.beamColor = 0x38f9d7;
        this.demoActionTimer = 0.35;

        //  Pre-populate 3 digits immediately so opening screen & screenshots look vibrant
        this.slots[3] = String(Phaser.Math.Between(1, 9));
        this.slots[4] = '*';
        this.slots[5] = String(Phaser.Math.Between(0, 9));
        this.cruncherIndex = isAutoDemo ? parseInt(this.slots[3], 10) : 0;

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.refreshDisplay();
    }

    cycleCruncher (dir)
    {
        if (this.autoDemo)
        {
            this.startGame(false);

            return;
        }

        if (this.invaded)
        {
            return;
        }

        this.cruncherIndex = (this.cruncherIndex + dir + 11) % 11;
        this.refreshDisplay();
    }

    handleFirePress ()
    {
        if (this.autoDemo)
        {
            this.startGame(false);

            return;
        }

        if (this.invaded)
        {
            this.startGame(false);

            return;
        }

        this.fireCruncher();
    }

    fireCruncher ()
    {
        const targetChar = this.symbols[this.cruncherIndex];
        let hitIndex = -1;

        //  Faithful to Paul Bunn lines 2-8: find leftmost matching slot
        for (let i = 0; i < 6; i++)
        {
            if (this.slots[i] === targetChar)
            {
                hitIndex = i;
                break;
            }
        }

        this.beamTimer = 0.16;

        if (hitIndex !== -1)
        {
            //  Shift digits to the left of hitIndex rightward by 1 (filling the crunched gap!)
            for (let i = hitIndex; i > 0; i--)
            {
                this.slots[i] = this.slots[i - 1];
            }

            this.slots[0] = '';

            let pts = (hitIndex + 1) * 10;
            const isMystery = (targetChar === '*');

            if (isMystery)
            {
                pts += Phaser.Math.Between(3, 9) * 100;
            }

            this.score += pts;

            if (!this.autoDemo)
            {
                this.highScore = Math.max(this.highScore, this.score);
            }

            this.beamTargetX = this.slotXs[hitIndex];
            this.beamColor = isMystery ? 0xffe066 : 0x38f9d7;
            this.sparkEmitter.explode(isMystery ? 28 : 14, this.slotXs[hitIndex], this.displayY);

            this.showPopup(isMystery ? `MYSTERY BONUS +${pts}!` : `+${pts}`, this.slotXs[hitIndex], isMystery ? '#ffe066' : '#38f9d7');
        }
        else
        {
            //  Whiff beam stops short
            this.beamTargetX = this.slotXs[0] - 26;
            this.beamColor = 0xff4d6d;
        }

        this.refreshDisplay();
    }

    showPopup (label, x, color)
    {
        this.tweens.killTweensOf(this.popupText);
        this.popupText.setPosition(x, 158).setText(label).setColor(color).setAlpha(1);
        this.tweens.add({
            targets: this.popupText,
            y: 136,
            alpha: 0,
            duration: 550,
            ease: 'Cubic.easeOut'
        });
    }

    advanceInvaders ()
    {
        //  If slot 0 is occupied, the next march invades your cruncher!
        if (this.slots[0] !== '')
        {
            if (this.autoDemo)
            {
                this.slots[0] = '';
            }
            else
            {
                this.invaded = true;
                this.highScore = Math.max(this.highScore, this.score);
                this.cameras.main.shake(260, 0.015);
                this.bannerText.setText('•• INVADED! ••').setVisible(true);
                this.subBannerText.setText(`FINAL SCORE: ${this.score}   (HIGH: ${this.highScore})  •  PRESS SPACE TO RETRY`).setVisible(true);

                return;
            }
        }

        //  Shift existing digits one slot left, spawn new digit or "*" at slot 5
        for (let i = 0; i < 5; i++)
        {
            this.slots[i] = this.slots[i + 1];
        }

        const roll = Phaser.Math.Between(0, 10);
        this.slots[5] = (roll === 10) ? '*' : String(roll);

        //  Gradually accelerate invasion speed (faithful to original line 225)
        if (Phaser.Math.Between(1, 5) === 1)
        {
            this.spawnInterval = Math.max(0.56, this.spawnInterval - 0.045);
        }

        this.refreshDisplay();
    }

    refreshDisplay ()
    {
        const sym = this.symbols[this.cruncherIndex];
        this.cruncherText.setText(sym).setColor(sym === '*' ? '#ff7b00' : '#ffe066');

        for (let i = 0; i < 6; i++)
        {
            const ch = this.slots[i];
            const color = (ch === '*') ? '#ffe066' : (i === 0 ? '#ff4d6d' : '#38f9d7');
            this.slotTexts[i].setText(ch).setColor(color);
        }

        this.scoreText.setText(`SCORE: ${this.score}`);
        this.highText.setText(`HIGH: ${this.highScore}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.beamTimer = Math.max(0, this.beamTimer - dt);

        if (!this.invaded)
        {
            this.spawnTimer -= dt;

            if (this.spawnTimer <= 0)
            {
                this.spawnTimer = this.spawnInterval;
                this.advanceInvaders();
            }

            if (this.autoDemo)
            {
                this.updateAutoDemo(dt);
            }
        }

        this.drawConsole(time);
    }

    updateAutoDemo (dt)
    {
        this.demoActionTimer -= dt;

        if (this.demoActionTimer > 0)
        {
            return;
        }

        this.demoActionTimer = 0.24;

        //  Pick the leftmost occupied slot and step cruncher toward it
        const targetSlot = this.slots.find((s) => s !== '');

        if (!targetSlot)
        {
            return;
        }

        const wantIdx = this.symbols.indexOf(targetSlot);

        if (this.cruncherIndex === wantIdx)
        {
            this.fireCruncher();
            this.demoActionTimer = 0.45;
        }
        else
        {
            const fwd = (wantIdx - this.cruncherIndex + 11) % 11;
            const bwd = (this.cruncherIndex - wantIdx + 11) % 11;
            this.cruncherIndex = (this.cruncherIndex + (fwd <= bwd ? 1 : -1) + 11) % 11;
            this.refreshDisplay();
        }
    }

    drawConsole (time)
    {
        const g = this.gfx;
        const fx = this.fxGfx;
        const hud = this.hudGfx;

        g.clear();
        fx.clear();
        hud.clear();

        //  Brushed dark titanium retro desktop chassis
        g.fillLinearGradient(0, 48, 0, 558, [ 0x1a2234, 0x0f172a, 0x090d16 ]);
        g.fillRect(0, 48, 800, 510);

        //  Main beveled arcade unit housing
        g.fillLinearGradient(44, 82, 44, 536, [ 0x263248, 0x172033, 0x0e1525 ]);
        g.fillRoundedRect(44, 82, 712, 454, 24);
        g.lineStyle(3, 0x3b4d6b, 1);
        g.strokeRoundedRect(44, 82, 712, 454, 24);

        //  Recessed black glass VFD screen bezel
        g.fillStyle(0x050b12, 1);
        g.fillRoundedRect(this.screenX, this.screenY, this.screenW, this.screenH, 16);
        g.lineStyle(3, this.invaded ? 0xff4d6d : 0x164e63, 1);
        g.strokeRoundedRect(this.screenX, this.screenY, this.screenW, this.screenH, 16);

        //  Subtle phosphor glow behind the active VFD area
        g.fillRadialGradient(400, this.displayY, 30, 340, [
            { color: 0x14b8a6, alpha: 0.14, offset: 0 },
            { color: 0x0891b2, alpha: 0.04, offset: 0.7 },
            { color: 0x050b12, alpha: 0, offset: 1 }
        ]);
        g.fillRoundedRect(this.screenX + 4, this.screenY + 4, this.screenW - 8, this.screenH - 8, 12);

        //  Barrier divider separating your Number Cruncher from the 6 invading columns
        const barX = 210;
        g.lineStyle(4, this.slots[0] !== '' ? 0xff4d6d : 0xffe066, 0.85);
        g.lineBetween(barX, this.screenY + 18, barX, this.screenY + this.screenH - 18);

        //  Subtle column frames for each of the 6 slots
        for (let i = 0; i < 6; i++)
        {
            const sx = this.slotXs[i];
            g.fillStyle(0x0d1b2a, 0.72);
            g.fillRoundedRect(sx - 34, this.displayY - 46, 68, 92, 10);
            g.lineStyle(1.5, i === 0 && this.slots[0] !== '' ? 0xff4d6d : 0x1e3a5f, 0.85);
            g.strokeRoundedRect(sx - 34, this.displayY - 46, 68, 92, 10);
        }

        //  Cruncher chamber frame
        g.fillStyle(0x171d2e, 0.9);
        g.fillRoundedRect(this.cruncherX - 42, this.displayY - 48, 84, 96, 12);
        g.lineStyle(2, 0xffe066, 0.85);
        g.strokeRoundedRect(this.cruncherX - 42, this.displayY - 48, 84, 96, 12);

        //  March progress meter along top of VFD screen
        const marchFrac = Phaser.Math.Clamp(1 - (this.spawnTimer / this.spawnInterval), 0, 1);
        g.fillStyle(0x0f2537, 1);
        g.fillRoundedRect(this.screenX + 20, this.screenY + 12, this.screenW - 40, 6, 3);
        g.fillLinearGradient(this.screenX + 20, 0, this.screenX + this.screenW - 20, 0, [ 0x38f9d7, 0xffe066, 0xff4d6d ]);
        g.fillRoundedRect(this.screenX + 20, this.screenY + 12, Math.max(6, (this.screenW - 40) * marchFrac), 6, 3);

        //  Glowing laser crunch beam
        if (this.beamTimer > 0)
        {
            const a = this.beamTimer / 0.16;
            fx.lineStyle(12, this.beamColor, a * 0.35);
            fx.lineBetween(this.cruncherX + 42, this.displayY, this.beamTargetX, this.displayY);
            fx.lineStyle(4, 0xffffff, a);
            fx.lineBetween(this.cruncherX + 42, this.displayY, this.beamTargetX, this.displayY);
            fx.fillStyle(this.beamColor, a * 0.9);
            fx.fillCircle(this.beamTargetX, this.displayY, 16 * a);
        }

        //  Top & bottom HUD strips
        hud.fillStyle(0x060b14, 0.88);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
