//  Single-file Whack-a-Mole showcase for Phaser 4 (no physics engine required).
//  Demonstrates pointer hit-testing, tween-driven setCrop burrow reveals,
//  a custom animated mallet cursor, timed wave scheduling, streak bonuses,
//  and Phaser 4 ParticleEmitters.

class WhackAMole extends Phaser.Scene
{
    constructor ()
    {
        super('WhackAMole');

        this.slots = [];
        this.mallet;
        this.bonkEmitter;

        this.scoreText;
        this.timeText;
        this.bestText;
        this.streakText;
        this.card;
        this.titleText;
        this.promptText;
        this.startKey;

        this.state = 'title';
        this.score = 0;
        this.bestScore = 0;
        this.timeLeft = 45;
        this.streak = 0;
        this.whacks = 0;
        this.swings = 0;

        this.countdownEvent = null;
        this.nextPopAt = 0;
    }

    preload ()
    {
        this.load.setPath('assets/games/whack-a-mole/');
        this.load.image('mole', 'mole.png');
        this.load.image('moleBonked', 'mole-bonked.png');
        this.load.image('moleGold', 'mole-gold.png');
        this.load.image('hole', 'hole.png');
        this.load.image('mallet', 'mallet.png');

        this.load.setPath('assets/');
        this.load.image('meadow', 'sets/background.png');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('bonk', 'audio/SoundEffects/p-ping.mp3');
        this.load.audio('goldBonk', 'audio/SoundEffects/pickup.wav');
        this.load.audio('whiff', 'audio/SoundEffects/wall.wav');
    }

    create ()
    {
        //  Sunny meadow scenery + rich green lawn below the treeline for the 3x3 burrows
        this.add.image(400, 190, 'meadow').setDisplaySize(800, 380);
        this.add.rectangle(400, 390, 800, 420, 0x56b95c);

        //  Subtle darker lawn stripes for crisp arcade carnival visual rhythm
        for (let row = 0; row < 3; row++)
        {
            this.add.rectangle(400, 232 + (row * 136), 720, 96, 0x4aa851, 0.45);
        }

        //  Tiny procedural star burst texture for whack particles
        if (!this.textures.exists('starSpark'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(5, 5, 5);
            gfx.generateTexture('starSpark', 10, 10);
            gfx.destroy();
        }

        this.bonkEmitter = this.add.particles(0, 0, 'starSpark', {
            speed: { min: 70, max: 220 },
            angle: { min: 190, max: 350 },
            scale: { start: 1.2, end: 0 },
            lifespan: 380,
            gravityY: 360,
            tint: [ 0xffee44, 0xffffff, 0xffaa33 ],
            emitting: false
        }).setDepth(25);

        //  Build the 3x3 grid of burrow slots
        const cols = [ 200, 400, 600 ];
        const rows = [ 250, 386, 522 ];

        this.slots = [];

        for (let r = 0; r < rows.length; r++)
        {
            for (let c = 0; c < cols.length; c++)
            {
                const hx = cols[c];
                const hy = rows[r];

                //  Dirt burrow mound behind the mole
                this.add.image(hx, hy, 'hole').setDepth((r * 2) + 1);

                //  Mole anchored at bottom-center; setCrop reveals it smoothly out of the hole
                const baseY = hy + 16;
                const mole = this.add.image(hx, baseY, 'mole')
                    .setOrigin(0.5, 1)
                    .setDepth((r * 2) + 2)
                    .setCrop(0, 0, 112, 0);

                const slot = {
                    x: hx,
                    y: hy,
                    baseY,
                    mole,
                    reveal: 0,
                    state: 'hidden',
                    isGold: false,
                    tween: null,
                    hideTimer: null
                };

                mole.on('pointerdown', (pointer) => this.onWhackSlot(slot, pointer));

                this.slots.push(slot);
            }
        }

        //  Top HUD bar
        this.add.rectangle(400, 28, 800, 56, 0x1a3320, 0.72).setDepth(28);
        this.scoreText = this.add.bitmapText(20, 16, 'arcade', 'SCORE 0', 18).setDepth(30);
        this.timeText = this.add.bitmapText(400, 16, 'arcade', 'TIME 45', 18)
            .setOrigin(0.5, 0)
            .setTint(0xffdd55)
            .setDepth(30);
        this.bestText = this.add.bitmapText(780, 16, 'arcade', 'BEST 0', 18)
            .setOrigin(1, 0)
            .setTint(0x88ffaa)
            .setDepth(30);

        this.streakText = this.add.bitmapText(400, 66, 'arcade', '', 15)
            .setOrigin(0.5, 0)
            .setTint(0xffee44)
            .setDepth(30);

        //  Wooden carnival mallet follows the mouse pointer and swings on every click
        this.mallet = this.add.image(400, 300, 'mallet')
            .setOrigin(0.25, 0.8)
            .setDepth(40)
            .setVisible(false);

        this.input.on('pointermove', (pointer) =>
        {
            if (this.state === 'playing')
            {
                this.mallet.setVisible(true);
                this.mallet.setPosition(pointer.x + 14, pointer.y + 8);
            }
        });

        this.input.on('pointerdown', (pointer, currentlyOver) =>
        {
            if (this.state === 'title' || this.state === 'gameover')
            {
                this.startGame();
                return;
            }

            this.swings++;
            this.swingMallet(pointer.x, pointer.y);

            //  Clicking empty grass plays a soft whiff sound
            if (currentlyOver.length === 0)
            {
                this.sound.play('whiff', { volume: 0.2 });
            }
        });

        //  Title / Results card
        this.card = this.add.rectangle(400, 310, 560, 280, 0x1a3320, 0.88)
            .setStrokeStyle(3, 0xffdd55)
            .setDepth(34);

        this.titleText = this.add.bitmapText(400, 224, 'arcade', 'WHACK-A-MOLE', 32)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setDepth(35);

        this.promptText = this.add.bitmapText(
            400,
            336,
            'arcade',
            'CLICK MOLES AS THEY POP UP\nGOLDEN CROWN MOLES = 3X POINTS\n\n45 SECONDS ON THE CLOCK\nCLICK OR PRESS SPACE',
            13
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(35);

        this.startKey = this.input.keyboard.addKey('SPACE');
        this.startKey.on('down', () =>
        {
            if (this.state !== 'playing')
            {
                this.startGame();
            }
        });
    }

    startGame ()
    {
        this.state = 'playing';
        this.score = 0;
        this.timeLeft = 45;
        this.streak = 0;
        this.whacks = 0;
        this.swings = 0;

        this.scoreText.setText('SCORE 0');
        this.timeText.setText('TIME 45').setTint(0xffdd55);
        this.streakText.setText('');

        this.card.setVisible(false);
        this.titleText.setVisible(false);
        this.promptText.setVisible(false);

        for (const slot of this.slots)
        {
            this.resetSlot(slot);
        }

        if (this.countdownEvent)
        {
            this.countdownEvent.remove();
        }

        //  1-second arcade countdown clock
        this.countdownEvent = this.time.addEvent({
            delay: 1000,
            callback: this.onSecondTick,
            callbackScope: this,
            repeat: 44
        });

        this.nextPopAt = this.time.now + 350;
    }

    onSecondTick ()
    {
        this.timeLeft--;
        this.timeText.setText('TIME ' + String(this.timeLeft).padStart(2, '0'));

        if (this.timeLeft <= 10)
        {
            this.timeText.setTint(0xff5555);
        }

        if (this.timeLeft <= 0)
        {
            this.endGame();
        }
    }

    resetSlot (slot)
    {
        if (slot.tween)
        {
            slot.tween.stop();
            slot.tween = null;
        }

        if (slot.hideTimer)
        {
            slot.hideTimer.remove();
            slot.hideTimer = null;
        }

        slot.state = 'hidden';
        slot.isGold = false;
        slot.reveal = 0;
        slot.mole.disableInteractive();
        this.applySlotReveal(slot);
    }

    applySlotReveal (slot)
    {
        //  Slide upward out of the hole while expanding the crop height from 0 to 112px
        const clamped = Phaser.Math.Clamp(slot.reveal, 0, 1);
        const visibleHeight = Math.round(clamped * 112);

        slot.mole.y = slot.baseY + ((1 - clamped) * 78);
        slot.mole.setCrop(0, 0, 112, visibleHeight);
    }

    popRandomMole ()
    {
        const hiddenSlots = this.slots.filter((s) => s.state === 'hidden');

        if (hiddenSlots.length === 0)
        {
            return;
        }

        const slot = Phaser.Utils.Array.GetRandom(hiddenSlots);
        const isGold = Math.random() < 0.2;

        slot.state = 'up';
        slot.isGold = isGold;
        slot.mole.setTexture(isGold ? 'moleGold' : 'mole');
        slot.mole.setInteractive({ useHandCursor: true });

        //  Speed up pop-up duration as the clock winds down
        const progress = 1 - (this.timeLeft / 45);
        const stayTime = isGold
            ? Math.max(580, 980 - (progress * 320))
            : Math.max(760, 1450 - (progress * 520));

        slot.tween = this.tweens.add({
            targets: slot,
            reveal: 1,
            duration: 180,
            ease: 'Back.easeOut',
            onUpdate: () => this.applySlotReveal(slot)
        });

        //  Duck back down if the player didn't whack in time
        slot.hideTimer = this.time.delayedCall(stayTime, () =>
        {
            if (slot.state === 'up')
            {
                this.streak = 0;
                this.streakText.setText('');
                this.retractSlot(slot);
            }
        });
    }

    retractSlot (slot)
    {
        slot.state = 'hiding';
        slot.mole.disableInteractive();

        if (slot.tween)
        {
            slot.tween.stop();
        }

        slot.tween = this.tweens.add({
            targets: slot,
            reveal: 0,
            duration: 150,
            ease: 'Quad.easeIn',
            onUpdate: () => this.applySlotReveal(slot),
            onComplete: () =>
            {
                slot.state = 'hidden';
            }
        });
    }

    onWhackSlot (slot, pointer)
    {
        if (this.state !== 'playing' || slot.state !== 'up' || slot.reveal < 0.25)
        {
            return;
        }

        slot.state = 'bonked';

        if (slot.hideTimer)
        {
            slot.hideTimer.remove();
            slot.hideTimer = null;
        }

        this.whacks++;
        this.streak++;

        const basePoints = slot.isGold ? 30 : 10;
        const streakBonus = this.streak >= 5 ? 2 : 1;
        const gained = basePoints * streakBonus;

        this.score += gained;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + this.bestScore);
        }

        this.streakText.setText(this.streak >= 3 ? 'STREAK ' + this.streak + (streakBonus > 1 ? ' (2X!)' : '') : '');

        //  Swap to dizzy-stars bonked mole expression and trigger juicy feedback
        slot.mole.setTexture('moleBonked');
        this.bonkEmitter.explode(slot.isGold ? 18 : 10, slot.x, slot.y - 42);
        this.cameras.main.shake(90, 0.006);

        if (slot.isGold)
        {
            this.sound.play('goldBonk', { volume: 0.5 });
        }
        else
        {
            this.sound.play('bonk', { volume: 0.45, detune: Math.min(this.streak * 40, 400) });
        }

        this.showPopup(slot.x, slot.y - 74, '+' + gained, slot.isGold ? 0xffee44 : 0xffffff);

        //  Hold the dizzy expression briefly before retracting into the burrow
        this.time.delayedCall(260, () =>
        {
            if (slot.state === 'bonked')
            {
                this.retractSlot(slot);
            }
        });
    }

    swingMallet (x, y)
    {
        this.mallet.setVisible(true);
        this.mallet.setPosition(x + 14, y + 8);
        this.tweens.killTweensOf(this.mallet);
        this.mallet.setAngle(22);

        this.tweens.add({
            targets: this.mallet,
            angle: -46,
            duration: 70,
            ease: 'Quad.easeOut',
            yoyo: true
        });
    }

    showPopup (x, y, label, tint)
    {
        const text = this.add.bitmapText(x, y, 'arcade', label, 18)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(32);

        this.tweens.add({
            targets: text,
            y: y - 40,
            alpha: 0,
            duration: 600,
            ease: 'Quad.easeOut',
            onComplete: () => text.destroy()
        });
    }

    endGame ()
    {
        this.state = 'gameover';
        this.mallet.setVisible(false);

        for (const slot of this.slots)
        {
            if (slot.state !== 'hidden')
            {
                this.retractSlot(slot);
            }
        }

        const accuracy = this.swings > 0 ? Math.min(100, Math.round((this.whacks / this.swings) * 100)) : 0;

        this.card.setVisible(true);
        this.titleText.setText('TIME UP!').setTint(0xffdd55).setVisible(true);
        this.promptText.setText(
            'SCORE  ' + this.score +
            '\nBEST   ' + this.bestScore +
            '\nWHACKS ' + this.whacks +
            '\nACCURACY ' + accuracy + ' PCT' +
            '\n\nCLICK OR PRESS SPACE'
        ).setVisible(true);
    }

    update (time)
    {
        if (this.state !== 'playing')
        {
            return;
        }

        //  Allow up to 2 moles early on, ramping to 3 simultaneous moles late in the round
        const activeMoles = this.slots.filter((s) => s.state !== 'hidden').length;
        const maxActive = this.timeLeft <= 18 ? 3 : 2;

        if (time >= this.nextPopAt && activeMoles < maxActive)
        {
            this.popRandomMole();
            const progress = 1 - (this.timeLeft / 45);
            const delay = Math.round(780 - (progress * 380));
            this.nextPopAt = time + Phaser.Math.Between(delay - 120, delay + 120);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#56b95c',
    parent: 'phaser-example',
    scene: [ WhackAMole ]
};

const game = new Phaser.Game(config);
