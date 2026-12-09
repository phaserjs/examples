//  ============================================================================
//  REACTION TIMER
//  Reimagined in Phaser 4.3 SDF Graphics from the 1983 Atari 400/800 BASIC
//  listing "Reaction Timer" by Paul Bunn (November 1981), published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 81-82.
//
//  Wait through the tense countdown for the glowing orb to flash on screen,
//  then strike first! Jump the gun and you get called a CHEAT while your
//  opponent claims the point. First to 10 points wins the reflex duel!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        this.gfx = this.add.graphics().setDepth(2);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('reflexDot'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(5, 5, 5);
            tex.generateTexture('reflexDot', 10, 10);
            tex.destroy();
        }

        this.burstEmitter = this.add.particles(0, 0, 'reflexDot', {
            speed: { min: 90, max: 320 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.3, end: 0 },
            lifespan: 520,
            tint: [ 0xffe066, 0x38e8ff, 0xff4d6d, 0xffffff ],
            emitting: false
        }).setDepth(14);

        //  Arena playfield rectangle
        this.arena = { x: 118, y: 112, w: 564, h: 356 };

        //  Top HUD
        this.add.text(20, 14, 'REACTION TIMER', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.modeBadge = this.add.text(206, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#090d1a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.bestMsText = this.add.text(780, 16, 'BEST REFLEX: --- ms', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(1, 0).setDepth(12);

        //  Mode toggle pill
        this.modeBtnBg = this.add.rectangle(444, 24, 134, 28, 0x1e293b, 0.94)
            .setStrokeStyle(1.5, 0x475569)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        this.modeBtnText = this.add.text(444, 24, '1P VS AI BOT', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(13);

        this.modeBtnBg.on('pointerdown', () =>
        {
            this.vsAI = !this.vsAI;
            this.startMatch(false);
        });

        //  Left & Right player score headers
        this.p1Label = this.add.text(60, 88, 'P1', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ff4d6d'
        }).setOrigin(0.5).setDepth(12);

        this.p1ScoreText = this.add.text(60, 492, '0 / 10', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ff4d6d'
        }).setOrigin(0.5).setDepth(12);

        this.p2Label = this.add.text(740, 88, 'AI', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setOrigin(0.5).setDepth(12);

        this.p2ScoreText = this.add.text(740, 492, '0 / 10', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setOrigin(0.5).setDepth(12);

        //  Center status & chronometer readout
        this.statusText = this.add.text(400, 74, 'WAIT FOR THE FLASH...', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5).setDepth(12);

        this.chronoText = this.add.text(400, 290, '', {
            fontFamily: 'monospace',
            fontSize: '36px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#090d1a',
            strokeThickness: 6,
            align: 'center'
        }).setOrigin(0.5).setDepth(12);

        this.subChronoText = this.add.text(400, 344, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#090d1a',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(12);

        //  Clickable P1 / P2 strike pads below the arena
        this.p1Pad = this.createStrikePad(258, 514, 240, 46, 'P1 STRIKE (SPACE / A)', 0x881337, '#fda4af', () => this.handleStrike(1));
        this.p2Pad = this.createStrikePad(542, 514, 240, 46, 'AI BOT', 0x0c4a6e, '#7dd3fc', () => this.handleStrike(2));

        this.add.text(400, 574, 'P1: SPACE / A / LEFT PAD   |   P2 (2P Mode): ENTER / L / RIGHT PAD   |   M: 1P/2P   |   R: Reset', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.keys = this.input.keyboard.addKeys('SPACE,A,ENTER,L,M,R');

        this.keys.SPACE.on('down', () => this.handleStrike(1));
        this.keys.A.on('down', () => this.handleStrike(1));
        this.keys.ENTER.on('down', () =>
        {
            if (this.autoDemo || this.state === 'matchover')
            {
                this.startMatch(false);
            }
            else if (!this.vsAI)
            {
                this.handleStrike(2);
            }
        });
        this.keys.L.on('down', () =>
        {
            if (!this.vsAI && !this.autoDemo)
            {
                this.handleStrike(2);
            }
        });
        this.keys.M.on('down', () =>
        {
            this.vsAI = !this.vsAI;
            this.startMatch(false);
        });
        this.keys.R.on('down', () => this.startMatch(false));

        this.vsAI = true;
        this.bestMs = null;
        this.startMatch(true);
    }

    createStrikePad (x, y, w, h, label, fill, color, callback)
    {
        const bg = this.add.rectangle(x, y, w, h, fill, 0.92)
            .setStrokeStyle(2, 0x94a3b8, 0.6)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        const text = this.add.text(x, y, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color
        }).setOrigin(0.5).setDepth(13);

        bg.on('pointerdown', () => callback());

        return { bg, text };
    }

    startMatch (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.scores = [ 0, 0 ];
        this.roundNum = 1;

        this.modeBtnText.setText(this.vsAI ? '1P VS AI BOT' : '2P LOCAL DUEL');
        this.p2Label.setText(this.vsAI ? 'AI' : 'P2');
        this.p2Pad.text.setText(this.vsAI ? 'AI BOT (AUTO)' : 'P2 STRIKE (ENTER / L)');

        this.beginRound(isAutoDemo);
    }

    beginRound (instantOrb = false)
    {
        this.state = instantOrb ? 'active' : 'waiting';
        this.waitTimer = instantOrb ? 0 : Phaser.Math.FloatBetween(1.4, 3.6);
        this.resultTimer = 0;
        this.reactionElapsed = 0;
        this.aiReactionTarget = Phaser.Math.FloatBetween(0.24, 0.39);
        this.demoP1Target = Phaser.Math.FloatBetween(0.21, 0.37);

        this.orb = {
            x: Phaser.Math.Between(this.arena.x + 68, this.arena.x + this.arena.w - 68),
            y: Phaser.Math.Between(this.arena.y + 68, this.arena.y + this.arena.h - 68),
            color: Phaser.Utils.Array.GetRandom([ 0xffe066, 0x38e8ff, 0x4ade80, 0xff4d6d ])
        };

        this.chronoText.setText('');
        this.subChronoText.setText('');
        this.statusText
            .setText(instantOrb ? 'NOW! STRIKE!' : `ROUND ${this.roundNum}  •  WAIT FOR THE ORB...`)
            .setColor(instantOrb ? '#4ade80' : '#f8fafc');
        this.refreshScores();
    }

    handleStrike (player)
    {
        if (this.autoDemo)
        {
            this.startMatch(false);

            return;
        }

        if (this.state === 'matchover')
        {
            this.startMatch(false);

            return;
        }

        if (this.state === 'roundover')
        {
            this.roundNum++;
            this.beginRound(false);

            return;
        }

        if (this.vsAI && player === 2)
        {
            return;
        }

        if (this.state === 'waiting')
        {
            //  Pressed before the dot appeared! CHEAT! (Faithful to lines 1000 & 2000)
            const winner = (player === 1) ? 2 : 1;
            const cheaterName = (player === 1) ? 'PLAYER 1' : (this.vsAI ? 'AI' : 'PLAYER 2');
            this.cameras.main.shake(180, 0.01);
            this.awardPoint(winner, 'CHEAT! TOO SOON!', `${cheaterName} jumped the gun! Point to ${this.playerName(winner)}.`, '#ff4d6d');

            return;
        }

        if (this.state === 'active')
        {
            const ms = Math.round(this.reactionElapsed * 1000);

            if (player === 1 || !this.vsAI)
            {
                if (this.bestMs === null || ms < this.bestMs)
                {
                    this.bestMs = ms;
                    this.bestMsText.setText(`BEST REFLEX: ${this.bestMs} ms`);
                }
            }

            this.burstEmitter.explode(30, this.orb.x, this.orb.y);
            this.awardPoint(player, `${this.playerName(player)} WINS!`, `REACTION TIME: ${ms} ms (${(ms / 1000).toFixed(3)}s)`, player === 1 ? '#ff4d6d' : '#38e8ff');
        }
    }

    playerName (player)
    {
        if (player === 1)
        {
            return 'PLAYER 1';
        }

        return this.vsAI ? 'AI BOT' : 'PLAYER 2';
    }

    awardPoint (winner, title, subtitle, color)
    {
        this.scores[winner - 1]++;
        this.refreshScores();

        if (this.scores[winner - 1] >= 10)
        {
            this.state = 'matchover';
            this.resultTimer = 2.0;
            this.statusText.setText('MATCH COMPLETE!').setColor('#ffe066');
            this.chronoText.setText(`${this.playerName(winner)} WINS THE MATCH!`).setColor(color);
            this.subChronoText.setText(`FINAL SCORE ${this.scores[0]} - ${this.scores[1]}\nPRESS SPACE OR CLICK TO PLAY AGAIN`);
            this.burstEmitter.explode(48, 400, 260);
        }
        else
        {
            this.state = 'roundover';
            this.resultTimer = this.autoDemo ? 1.15 : 1.65;
            this.statusText.setText(`ROUND ${this.roundNum} RESULT`).setColor('#ffe066');
            this.chronoText.setText(title).setColor(color);
            this.subChronoText.setText(subtitle);
        }
    }

    refreshScores ()
    {
        this.p1ScoreText.setText(`${this.scores[0]} / 10`);
        this.p2ScoreText.setText(`${this.scores[1]} / 10`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        if (this.state === 'waiting')
        {
            this.waitTimer -= dt;

            if (this.waitTimer <= 0)
            {
                this.state = 'active';
                this.reactionElapsed = 0;
                this.statusText.setText('NOW! STRIKE!').setColor('#4ade80');
            }
        }
        else if (this.state === 'active')
        {
            this.reactionElapsed += dt;

            //  In auto-demo both P1 and AI race; in 1P mode AI strikes at aiReactionTarget
            if (this.autoDemo && this.reactionElapsed >= this.demoP1Target && this.demoP1Target <= this.aiReactionTarget)
            {
                const ms = Math.round(this.reactionElapsed * 1000);
                this.burstEmitter.explode(26, this.orb.x, this.orb.y);
                this.awardPoint(1, 'PLAYER 1 WINS!', `AUTO-DEMO REFLEX: ${ms} ms`, '#ff4d6d');
            }
            else if ((this.vsAI || this.autoDemo) && this.reactionElapsed >= this.aiReactionTarget)
            {
                const ms = Math.round(this.reactionElapsed * 1000);
                this.burstEmitter.explode(26, this.orb.x, this.orb.y);
                this.awardPoint(2, 'AI BOT WINS!', `REACTION TIME: ${ms} ms`, '#38e8ff');
            }
        }
        else if (this.state === 'roundover')
        {
            this.resultTimer -= dt;

            if (this.resultTimer <= 0)
            {
                this.roundNum++;
                this.beginRound(false);
            }
        }
        else if (this.state === 'matchover' && this.autoDemo)
        {
            this.resultTimer -= dt;

            if (this.resultTimer <= 0)
            {
                this.startMatch(true);
            }
        }

        this.drawArena(time);
    }

    drawArena (time)
    {
        const g = this.gfx;
        const hud = this.hudGfx;
        const a = this.arena;

        g.clear();
        hud.clear();

        //  Deep neon slate background
        g.fillLinearGradient(0, 48, 0, 558, [ 0x090d1a, 0x11182c, 0x070a14 ]);
        g.fillRect(0, 48, 800, 510);

        //  Left (P1) and Right (P2/AI) 10-point score towers
        for (let i = 0; i < 10; i++)
        {
            const py = 448 - i * 34;

            const lit1 = (i < this.scores[0]);
            g.fillStyle(lit1 ? 0xff4d6d : 0x1e293b, lit1 ? 1 : 0.75);
            g.fillRoundedRect(34, py, 52, 24, 6);

            const lit2 = (i < this.scores[1]);
            g.fillStyle(lit2 ? 0x38e8ff : 0x1e293b, lit2 ? 1 : 0.75);
            g.fillRoundedRect(714, py, 52, 24, 6);
        }

        //  Central reflex arena stage
        g.fillStyle(0x0b1224, 0.96);
        g.fillRoundedRect(a.x, a.y, a.w, a.h, 18);

        const borderCol = (this.state === 'active') ? 0x4ade80 : ((this.state === 'waiting') ? 0x334155 : 0xffe066);
        g.lineStyle(3, borderCol, 0.95);
        g.strokeRoundedRect(a.x, a.y, a.w, a.h, 18);

        //  Subtle crosshair grid inside arena
        g.lineStyle(1, 0x1e293b, 0.7);
        g.lineBetween(a.x + a.w * 0.5, a.y + 12, a.x + a.w * 0.5, a.y + a.h - 12);
        g.lineBetween(a.x + 12, a.y + a.h * 0.5, a.x + a.w - 12, a.y + a.h * 0.5);

        //  Waiting suspense pulse ring
        if (this.state === 'waiting')
        {
            const r = 46 + Math.sin(time * 0.008) * 10;
            g.lineStyle(2.5, 0x64748b, 0.55);
            g.strokeCircle(400, 290, r);
            g.fillStyle(0x334155, 0.4);
            g.fillCircle(400, 290, 12);
        }

        //  Active radiant target orb!
        if (this.state === 'active')
        {
            const ox = this.orb.x;
            const oy = this.orb.y;
            const ringR = 38 + Math.sin(time * 0.03) * 8;

            g.fillRadialGradient(ox, oy, 6, 56, [
                { color: 0xffffff, alpha: 0.95, offset: 0 },
                { color: this.orb.color, alpha: 0.75, offset: 0.4 },
                { color: this.orb.color, alpha: 0, offset: 1 }
            ]);
            g.fillCircle(ox, oy, 56);

            g.fillStyle(0xffffff, 1);
            g.fillCircle(ox, oy, 16);

            g.lineStyle(3, this.orb.color, 0.9);
            g.strokeCircle(ox, oy, ringR);
        }

        //  Top & bottom HUD bars
        hud.fillStyle(0x060914, 0.88);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);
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
