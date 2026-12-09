//  ============================================================================
//  SAFE CRACKER
//  Reimagined in Phaser 4.3 SDF Graphics from the 1983 Atari 400/800 BASIC
//  listing "Safe Cracker" by Terry Davies, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 42-55.
//
//  Crack Mrs. Warren Fitzdobody's Victorian safes! Switch on the desk lamp,
//  spin the brass combination dial, and listen for the tumbler CLICK within
//  +/- 5 of each secret number. Take more than 10 tries on any tumbler and
//  the police headlights will flash right through the window!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        this.gfx = this.add.graphics().setDepth(2);
        this.dialGfx = this.add.graphics().setDepth(5);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('coinSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(6, 6, 6);
            tex.generateTexture('coinSpark', 12, 12);
            tex.destroy();
        }

        this.coinEmitter = this.add.particles(0, 0, 'coinSpark', {
            speed: { min: 110, max: 300 },
            angle: { min: 210, max: 330 },
            scale: { start: 1.2, end: 0.4 },
            lifespan: 1100,
            gravityY: 420,
            tint: [ 0xffe066, 0xf59e0b, 0xfef08a ],
            emitting: false
        }).setDepth(15);

        //  Safe dial center geometry (centered cleanly inside the 334..720 safe body)
        this.dialX = 527;
        this.dialY = 304;
        this.dialRadius = 90;

        //  HUD text
        this.add.text(20, 14, 'SAFE CRACKER', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.roomText = this.add.text(240, 16, 'ROOM 1  •  TUMBLER 1 / 3', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setDepth(12);

        this.triesText = this.add.text(566, 16, 'TRIES LEFT: 10', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5, 0).setDepth(12);

        this.coinsText = this.add.text(780, 16, 'COINS: 0', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#fbbf24'
        }).setOrigin(1, 0).setDepth(12);

        //  Selected dial number readout inside the brass hub
        this.dialReadout = this.add.text(this.dialX, this.dialY - 6, '50', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#fef3c7'
        }).setOrigin(0.5).setDepth(8);

        this.dialSubText = this.add.text(this.dialX, this.dialY + 22, 'DIAL', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#d97706'
        }).setOrigin(0.5).setDepth(8);

        //  Left-side heist notebook & message readout
        this.statusBoxText = this.add.text(172, 344, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fef3c7',
            align: 'center',
            wordWrap: { width: 256 }
        }).setOrigin(0.5, 0).setDepth(8);

        this.historyTitle = this.add.text(56, 424, 'RECENT ATTEMPTS:', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setDepth(8);

        this.historyText = this.add.text(56, 444, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#cbd5e1',
            lineSpacing: 5
        }).setDepth(8);

        //  Interactive control buttons centered cleanly below the safe dial
        this.btnMinusTen = this.createButton(378, 474, 52, 34, '-10', () => this.nudgeDial(-10));
        this.btnMinusOne = this.createButton(436, 474, 46, 34, '-1', () => this.nudgeDial(-1));
        this.btnTry = this.createButton(527, 474, 114, 36, 'TRY NUMBER', () => this.submitGuess(), 0xd97706, '#0f172a');
        this.btnPlusOne = this.createButton(618, 474, 46, 34, '+1', () => this.nudgeDial(1));
        this.btnPlusTen = this.createButton(676, 474, 52, 34, '+10', () => this.nudgeDial(10));

        //  Side lamp toggle button on upper-right
        this.lampBtn = this.createButton(736, 98, 86, 28, 'LAMP: ON', () =>
        {
            this.lampOn = !this.lampOn;
            this.lampBtn.text.setText(this.lampOn ? 'LAMP: ON' : 'LAMP: OFF');
        }, 0x334155, '#ffe066');

        this.add.text(400, 574, 'DRAG DIAL / ARROWS / TYPE 0-9: Aim   |   ENTER / SPACE / TRY: Test   |   R: New Heist', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Keyboard & dial drag input
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,W,S,SPACE,ENTER,SHIFT,R');

        this.keys.R.on('down', () => this.startNewHeist());
        this.keys.SPACE.on('down', () => this.handleConfirmAction());
        this.keys.ENTER.on('down', () => this.handleConfirmAction());

        this.cursors.left.on('down', () => this.nudgeDial(this.keys.SHIFT.isDown ? -10 : -1));
        this.cursors.right.on('down', () => this.nudgeDial(this.keys.SHIFT.isDown ? 10 : 1));
        this.keys.A.on('down', () => this.nudgeDial(this.keys.SHIFT.isDown ? -10 : -1));
        this.keys.D.on('down', () => this.nudgeDial(this.keys.SHIFT.isDown ? 10 : 1));
        this.cursors.up.on('down', () => this.nudgeDial(10));
        this.cursors.down.on('down', () => this.nudgeDial(-10));
        this.keys.W.on('down', () => this.nudgeDial(10));
        this.keys.S.on('down', () => this.nudgeDial(-10));

        //  Direct two-digit typing support (just like the 1983 Atari keyboard prompt!)
        this.typedBuffer = '';
        this.input.keyboard.on('keydown', (event) =>
        {
            if (this.state !== 'playing')
            {
                return;
            }

            if (event.key >= '0' && event.key <= '9')
            {
                this.typedBuffer = (this.typedBuffer + event.key).slice(-2);
                const val = Phaser.Math.Clamp(parseInt(this.typedBuffer, 10), 1, 99);
                this.setDialValue(val);
            }
        });

        //  Smooth drag rotation directly on the brass safe dial
        this.draggingDial = false;

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.state === 'busted' || this.state === 'cracked')
            {
                this.handleConfirmAction();

                return;
            }

            const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.dialX, this.dialY);

            if (dist >= 32 && dist <= this.dialRadius + 24)
            {
                this.draggingDial = true;
                this.updateDialFromPointer(pointer);
            }
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (this.draggingDial && pointer.isDown && this.state === 'playing')
            {
                this.updateDialFromPointer(pointer);
            }
        });

        this.input.on('pointerup', () =>
        {
            this.draggingDial = false;
        });

        this.bestCoins = 0;
        this.startNewHeist();
    }

    createButton (x, y, w, h, label, callback, fill = 0x1e293b, textColor = '#f8fafc')
    {
        const bg = this.add.rectangle(x, y, w, h, fill, 0.95)
            .setStrokeStyle(1.5, 0x64748b)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        const text = this.add.text(x, y, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: textColor
        }).setOrigin(0.5).setDepth(13);

        bg.on('pointerdown', () => callback());

        return { bg, text };
    }

    startNewHeist ()
    {
        this.room = 1;
        this.coins = 0;
        this.lampOn = true;
        this.lampBtn.text.setText('LAMP: ON');
        this.setupSafe();
    }

    setupSafe ()
    {
        this.state = 'playing';
        this.tumblerIndex = 0;
        this.triesLeft = 10;

        //  Three secret numbers 10..90 (original line 2000: INT(RND(1)*81)+10)
        this.combo = [
            Phaser.Math.Between(10, 90),
            Phaser.Math.Between(10, 90),
            Phaser.Math.Between(10, 90)
        ];

        this.unlocked = [ false, false, false ];
        this.dialValue = 50;
        this.visualDialVal = 50;
        this.typedBuffer = '';
        this.clickPulse = 0;
        this.doorOpenProgress = 0;
        this.attemptsLog = [];
        this.lastClickRange = null;

        this.statusBoxText.setText(
            'MRS. FITZDOBODY\'S SAFE\nSpin the dial & listen for a CLICK within ±5!'
        ).setColor('#fef3c7');

        this.refreshHud();
    }

    nudgeDial (delta)
    {
        if (this.state !== 'playing')
        {
            return;
        }

        let next = this.dialValue + delta;

        if (next > 99)
        {
            next -= 99;
        }
        else if (next < 1)
        {
            next += 99;
        }

        this.typedBuffer = '';
        this.setDialValue(next);
    }

    setDialValue (val)
    {
        this.dialValue = Phaser.Math.Clamp(Math.round(val), 1, 99);
        this.dialReadout.setText(String(this.dialValue).padStart(2, '0'));
    }

    updateDialFromPointer (pointer)
    {
        const ang = Math.atan2(pointer.y - this.dialY, pointer.x - this.dialX);
        let norm = (ang + Math.PI * 0.5) / (Math.PI * 2);

        if (norm < 0)
        {
            norm += 1;
        }

        const val = Phaser.Math.Clamp(Math.round(norm * 99) || 1, 1, 99);
        this.typedBuffer = '';
        this.setDialValue(val);
    }

    handleConfirmAction ()
    {
        if (this.state === 'playing')
        {
            this.submitGuess();
        }
        else if (this.state === 'cracked')
        {
            this.room++;
            this.setupSafe();
        }
        else if (this.state === 'busted')
        {
            this.startNewHeist();
        }
    }

    submitGuess ()
    {
        if (this.state !== 'playing')
        {
            return;
        }

        const guess = this.dialValue;
        const secret = this.combo[this.tumblerIndex];
        const diff = Math.abs(guess - secret);

        this.typedBuffer = '';

        if (guess === secret)
        {
            this.unlocked[this.tumblerIndex] = true;
            this.clickPulse = 1.0;
            this.attemptsLog.unshift(`#${this.tumblerIndex + 1} [${String(guess).padStart(2, '0')}] UNLOCKED!`);
            this.attemptsLog = this.attemptsLog.slice(0, 5);
            this.lastClickRange = null;

            if (this.tumblerIndex === 2)
            {
                //  Safe cracked! Award 100-300 coins (original line 3028)
                const loot = Phaser.Math.Between(100, 300);
                this.coins += loot;
                this.bestCoins = Math.max(this.bestCoins, this.coins);
                this.state = 'cracked';

                this.tweens.add({
                    targets: this,
                    doorOpenProgress: 1,
                    duration: 550,
                    ease: 'Cubic.easeOut'
                });

                this.coinEmitter.explode(42, this.dialX, this.dialY);
                this.statusBoxText.setText(
                    `SAFE CRACKED!\n+${loot} GOLD COINS NICKED!\nPress SPACE or Click for Room ${this.room + 1}`
                ).setColor('#4ade80');
            }
            else
            {
                this.tumblerIndex++;
                this.triesLeft = 10;
                this.statusBoxText.setText(
                    `TUMBLER ${this.tumblerIndex} OPEN!\nYou are right! Now crack Tumbler ${this.tumblerIndex + 1}.`
                ).setColor('#4ade80');
            }

            this.refreshHud();

            return;
        }

        this.triesLeft--;

        if (this.triesLeft <= 0)
        {
            this.state = 'busted';
            this.cameras.main.shake(300, 0.012);
            this.attemptsLog.unshift(`ALARM! Code was ${this.combo.join('-')}`);
            this.attemptsLog = this.attemptsLog.slice(0, 5);

            this.statusBoxText.setText(
                `BLIMEY!! ALARM TRIGGERED!\nLET'S SCARPER... THE POLICE!\nYou nicked ${this.coins} coins. Press SPACE to retry.`
            ).setColor('#ff4d6d');

            this.refreshHud();

            return;
        }

        if (diff <= 5)
        {
            //  Within +/- 5 triggers the famous safe mechanism CLICK!
            this.clickPulse = 1.0;
            this.lastClickRange = guess;
            this.cameras.main.shake(90, 0.004);
            this.attemptsLog.unshift(`T${this.tumblerIndex + 1} [${String(guess).padStart(2, '0')}] *CLICK!* (±5)`);
            this.statusBoxText.setText(
                `*CLICK!* SO CLOSE!\nYou heard the tumbler within ±5 of ${String(guess).padStart(2, '0')}!`
            ).setColor('#ffe066');
        }
        else
        {
            const hint = (diff <= 15) ? 'faint hum' : 'dead silent';
            this.attemptsLog.unshift(`T${this.tumblerIndex + 1} [${String(guess).padStart(2, '0')}] ${hint}`);
            this.statusBoxText.setText(
                `NO CLICK (${hint.toUpperCase()})\nTry another number — ${this.triesLeft} tries left.`
            ).setColor('#cbd5e1');
        }

        this.attemptsLog = this.attemptsLog.slice(0, 5);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.roomText.setText(`ROOM ${this.room}  •  TUMBLER ${this.tumblerIndex + 1} / 3`);
        this.triesText
            .setText(`TRIES LEFT: ${this.triesLeft}`)
            .setColor(this.triesLeft <= 3 ? '#ff4d6d' : '#4ade80');
        this.coinsText.setText(`COINS: ${this.coins}`);
        this.historyText.setText(this.attemptsLog.join('\n') || 'Tip: Sweep in steps of 10\nto find the ±5 CLICK zone!');
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.visualDialVal = Phaser.Math.Linear(this.visualDialVal, this.dialValue, 0.25);
        this.clickPulse = Math.max(0, this.clickPulse - dt * 1.6);

        this.drawRoomAndSafe(time);
    }

    drawRoomAndSafe (time)
    {
        const g = this.gfx;
        const d = this.dialGfx;
        const hud = this.hudGfx;

        g.clear();
        d.clear();
        hud.clear();

        //  Victorian midnight study wallpaper background
        g.fillLinearGradient(0, 48, 0, 560, [ 0x161426, 0x1e1a33, 0x110f1d ]);
        g.fillRect(0, 48, 800, 512);

        //  Subtle vertical wallpaper stripes
        g.fillStyle(0xffffff, 0.025);

        for (let sx = 0; sx < 800; sx += 36)
        {
            g.fillRect(sx, 48, 12, 512);
        }

        //  Victorian window on upper-left (police headlights flash here when busted!)
        const winX = 52;
        const winY = 82;
        const winW = 240;
        const winH = 226;

        g.fillStyle(0x2d2438, 1);
        g.fillRoundedRect(winX - 8, winY - 8, winW + 16, winH + 16, 8);

        if (this.state === 'busted')
        {
            const sirenBlue = Math.sin(time * 0.02) > 0;
            g.fillLinearGradient(winX, winY, winX + winW, winY + winH,
                sirenBlue ? [ 0x2563eb, 0x60a5fa, 0x1d4ed8 ] : [ 0xdc2626, 0xf87171, 0x991b1b ]
            );
            g.fillRect(winX, winY, winW, winH);
        }
        else
        {
            g.fillLinearGradient(winX, winY, winX, winY + winH, [ 0x0b1530, 0x172554, 0x1e3a5f ]);
            g.fillRect(winX, winY, winW, winH);

            //  Crescent moon outside window
            g.fillStyle(0xfef9c3, 0.85);
            g.fillCircle(winX + 188, winY + 52, 22);
            g.fillStyle(0x0f1c3f, 1);
            g.fillCircle(winX + 196, winY + 46, 20);
        }

        //  Window panes & Venetian blinds
        g.lineStyle(5, 0x1e1b2e, 1);
        g.strokeRect(winX, winY, winW, winH);
        g.lineBetween(winX + winW / 2, winY, winX + winW / 2, winY + winH);
        g.lineBetween(winX, winY + winH / 2, winX + winW, winY + winH / 2);

        //  Note pad panel below window
        g.fillStyle(0x0f172a, 0.84);
        g.fillRoundedRect(44, 332, 256, 206, 12);
        g.lineStyle(1.5, this.state === 'busted' ? 0xff4d6d : 0x475569, 0.9);
        g.strokeRoundedRect(44, 332, 256, 206, 12);

        //  Massive riveted Victorian iron safe body
        const sx = 334;
        const sy = 122;
        const sw = 386;
        const sh = 416;

        //  Warm desk lamp cone if lamp is ON
        if (this.lampOn)
        {
            g.fillRadialGradient(this.dialX + 40, this.dialY - 50, 20, 310, [
                { color: 0xffe066, alpha: 0.22, offset: 0 },
                { color: 0xf59e0b, alpha: 0.08, offset: 0.55 },
                { color: 0xf59e0b, alpha: 0, offset: 1 }
            ]);
            g.fillCircle(this.dialX + 40, this.dialY - 50, 310);
        }

        //  Outer heavy iron vault casing
        g.fillLinearGradient(sx, sy, sx + sw, sy + sh, [ 0x334155, 0x1e293b, 0x0f172a ]);
        g.fillRoundedRect(sx, sy, sw, sh, 18);
        g.lineStyle(4, 0x475569, 1);
        g.strokeRoundedRect(sx, sy, sw, sh, 18);

        //  Steel rivets around outer safe frame
        g.fillStyle(0x64748b, 0.9);

        for (let rx = sx + 22; rx <= sx + sw - 22; rx += 42)
        {
            g.fillCircle(rx, sy + 14, 4);
            g.fillCircle(rx, sy + sh - 14, 4);
        }

        //  Recessed vault interior (visible when door swings open on crack!)
        const doorX = sx + 28;
        const doorY = sy + 32;
        const doorW = sw - 56;
        const doorH = sh - 102;

        if (this.doorOpenProgress > 0.02)
        {
            g.fillStyle(0x090d16, 1);
            g.fillRoundedRect(doorX, doorY, doorW, doorH, 10);

            //  Shining piles of gold coins inside the opened vault
            g.fillLinearGradient(doorX, doorY + doorH - 110, doorX, doorY + doorH, [ 0xfef08a, 0xf59e0b, 0xb45309 ]);
            g.fillEllipse(doorX + doorW * 0.5, doorY + doorH - 26, doorW * 0.85, 84);
            g.fillEllipse(doorX + doorW * 0.35, doorY + doorH - 42, 130, 56);
            g.fillEllipse(doorX + doorW * 0.65, doorY + doorH - 40, 120, 52);
        }

        //  Armored safe door (narrows as it swings open!)
        const doorScaleX = Math.max(0.14, 1 - this.doorOpenProgress * 0.86);
        const visW = doorW * doorScaleX;

        g.fillLinearGradient(doorX, doorY, doorX + visW, doorY + doorH, [ 0x475569, 0x334155, 0x1e293b ]);
        g.fillRoundedRect(doorX, doorY, visW, doorH, 10);
        g.lineStyle(2.5, 0x94a3b8, 0.65);
        g.strokeRoundedRect(doorX + 6, doorY + 6, Math.max(10, visW - 12), doorH - 12, 8);

        //  Three mechanical tumbler lock indicators centered cleanly above dial
        for (let i = 0; i < 3; i++)
        {
            const tx = 457 + i * 70;
            const ty = 178;
            const isOpen = this.unlocked[i];
            const isActive = (i === this.tumblerIndex && this.state === 'playing');

            d.fillStyle(isOpen ? 0x22c55e : (isActive ? 0xf59e0b : 0x1e293b), 1);
            d.fillRoundedRect(tx - 24, ty - 12, 48, 24, 8);
            d.lineStyle(2, isOpen ? 0x86efac : (isActive ? 0xffe066 : 0x475569), 1);
            d.strokeRoundedRect(tx - 24, ty - 12, 48, 24, 8);
        }

        //  Brass combination dial (visible while door is shut)
        if (this.doorOpenProgress < 0.35)
        {
            this.drawBrassDial(d, time);
        }

        //  Dim veil if the player switches the side lamp OFF (faithful to line 1043!)
        if (!this.lampOn && this.state !== 'busted')
        {
            d.fillStyle(0x020617, 0.72);
            d.fillRect(0, 48, 800, 512);
        }

        //  HUD top/bottom bars
        hud.fillStyle(0x0b0f1e, 0.88);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);
    }

    drawBrassDial (d, time)
    {
        const cx = this.dialX;
        const cy = this.dialY;
        const r = this.dialRadius;

        //  Outer bevel ring & click glow
        if (this.clickPulse > 0)
        {
            d.fillRadialGradient(cx, cy, r * 0.7, r + 24, [
                { color: 0xffe066, alpha: this.clickPulse * 0.65, offset: 0 },
                { color: 0xffe066, alpha: 0, offset: 1 }
            ]);
            d.fillCircle(cx, cy, r + 24);
        }

        d.fillRadialGradient(cx - 24, cy - 28, 12, r + 14, [ 0xfef08a, 0xd97706, 0x78350f ]);
        d.fillCircle(cx, cy, r + 8);

        d.fillStyle(0x0f172a, 1);
        d.fillCircle(cx, cy, r - 4);

        //  Highlight +/- 5 CLICK zone arc if the player just heard a click
        if (this.lastClickRange !== null && this.state === 'playing')
        {
            const a1 = ((this.lastClickRange - 5) / 99) * Math.PI * 2 - Math.PI * 0.5;
            const a2 = ((this.lastClickRange + 5) / 99) * Math.PI * 2 - Math.PI * 0.5;

            d.lineStyle(12, 0xffe066, 0.35 + 0.2 * Math.sin(time * 0.01));
            d.beginPath();
            d.arc(cx, cy, r - 20, a1, a2, false);
            d.strokePath();
        }

        //  100 crisp SDF graduation tick marks around the dial face
        for (let i = 0; i < 100; i += 2)
        {
            const ang = (i / 100) * Math.PI * 2 - Math.PI * 0.5;
            const major = (i % 10 === 0);
            const inner = major ? r - 24 : r - 15;
            const outer = r - 7;

            d.lineStyle(major ? 2.5 : 1.2, major ? 0xfef08a : 0x94a3b8, major ? 0.95 : 0.6);
            d.lineBetween(
                cx + Math.cos(ang) * inner,
                cy + Math.sin(ang) * inner,
                cx + Math.cos(ang) * outer,
                cy + Math.sin(ang) * outer
            );
        }

        //  Pointer needle indicating current dialValue (1..99)
        const needleAng = (this.visualDialVal / 99) * Math.PI * 2 - Math.PI * 0.5;
        const tipX = cx + Math.cos(needleAng) * (r - 10);
        const tipY = cy + Math.sin(needleAng) * (r - 10);

        d.lineStyle(4, 0xff4d6d, 1);
        d.lineBetween(cx + Math.cos(needleAng) * 44, cy + Math.sin(needleAng) * 44, tipX, tipY);

        //  Knurled central brass knob
        d.fillRadialGradient(cx - 10, cy - 10, 4, 52, [ 0x475569, 0x1e293b, 0x090d16 ]);
        d.fillCircle(cx, cy, 46);
        d.lineStyle(3, 0xd97706, 1);
        d.strokeCircle(cx, cy, 46);

        //  Animated stethoscope waveform neatly framed below the dial
        const waveY = 426;
        d.lineStyle(2, this.clickPulse > 0 ? 0xffe066 : 0x38bdf8, 0.85);
        d.beginPath();

        for (let wx = 0; wx <= 240; wx += 8)
        {
            const amp = 3 + this.clickPulse * 12;
            const wy = waveY + Math.sin(time * 0.015 + wx * 0.09) * amp * Math.sin((wx / 240) * Math.PI);

            if (wx === 0)
            {
                d.moveTo(cx - 120 + wx, wy);
            }
            else
            {
                d.lineTo(cx - 120 + wx, wy);
            }
        }

        d.strokePath();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#110f1d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
