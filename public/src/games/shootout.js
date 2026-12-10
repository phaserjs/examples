//  Wild West Shootout
//  A quick-draw duel from Usborne's Computer Battlegames, first made in Phaser 2 for Coding Tips 6 (February 2015).
//  Pixel art by Ilija for Photon Storm. The bitmap font was made with Littera.
//
//  Ten paces, a random wait, then DRAW. The cowboy's reaction time is a Timer Event:
//  shoot before it fires and you win. Shoot before DRAW and he's just as dead, but nobody calls it a fair fight.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        //  DRAW appears between 0.5 and 3 seconds after the tenth pace
        this.drawDelayMin = 500;
        this.drawDelayMax = 3000;

        //  Then the cowboy shoots between 100 ms and 500 ms after DRAW
        this.reactionTimeMin = 100;
        this.reactionTimeMax = 500;

        this.mode = 'pacing';
        this.pace = 0;
        this.roundOverAt = 0;
        this.muted = false;
    }

    preload ()
    {
        this.load.image('standoff', 'assets/games/shootout/standoff.png');
        this.load.image('win', 'assets/games/shootout/win.png');
        this.load.image('lose', 'assets/games/shootout/lose.png');
        this.load.image('draw', 'assets/games/shootout/draw.png');
        this.load.bitmapFont('western', 'assets/games/shootout/font.png', 'assets/games/shootout/font.xml');

        this.load.audio('step1', 'assets/audio/SoundEffects/steps1.mp3');
        this.load.audio('step2', 'assets/audio/SoundEffects/steps2.mp3');
        this.load.audio('pistol', 'assets/audio/SoundEffects/pistol.wav');
        this.load.audio('shotgun', 'assets/audio/SoundEffects/shotgun.wav');
    }

    create ()
    {
        //  Ilija's 640 x 480 scenes, framed in the middle of the canvas
        this.add.rectangle(400, 300, 652, 492, 0x8a5a32);
        this.cowboy = this.add.image(400, 300, 'standoff');
        this.drawSign = this.add.image(514, 455, 'draw').setOrigin(0).setVisible(false);

        this.add.bitmapText(400, 30, 'western', 'Wild West Shootout', 32).setOrigin(0.5);
        this.add.bitmapText(400, 570, 'western', 'Click or Space to shoot     R to duel again     M to mute', 16).setOrigin(0.5);

        //  Origin 1 pins each text's right edge to its x, and setRightAlign lines up every line on that edge
        this.paceText = this.add.bitmapText(710, 66, 'western', '', 64).setOrigin(1, 0);
        this.helpText = this.add.bitmapText(710, 530, 'western', '', 16).setOrigin(1, 1).setRightAlign();

        //  Both reaction times, in the sky after each round
        this.timeText = this.add.bitmapText(196, 62, 'western', '', 22);

        //  The sound toggle. A Zone gives it a fixed hit area, as the label's width changes with its text
        this.soundText = this.add.bitmapText(786, 30, 'western', 'Sound on', 16).setOrigin(1, 0.5);

        this.add.zone(786, 30, 160, 32).setOrigin(1, 0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', this.toggleSound, this);

        if (this.sound.locked)
        {
            this.soundText.setText('Click for sound');

            this.sound.once('unlocked', () => this.soundText.setText('Sound on'));
        }

        //  Clicking anywhere shoots, unless the click was on the sound toggle
        this.input.on('pointerdown', (pointer, currentlyOver) =>
        {
            if (currentlyOver.length === 0)
            {
                this.fire();
            }
        });

        this.input.keyboard.addKey('SPACE').on('down', this.fire, this);
        this.input.keyboard.addKey('M').on('down', this.toggleSound, this);
        this.input.keyboard.addKey('R').on('down', () =>
        {
            if (this.mode === 'over')
            {
                this.startRound();
            }
        });

        //  No title screen: the paces start straight away
        this.startRound();
    }

    startRound ()
    {
        this.mode = 'pacing';
        this.pace = 0;

        this.cowboy.setTexture('standoff');
        this.timeText.setText('');
        this.helpText.setText('After 10 paces,\nwait for Draw.\nThen shoot first!');

        //  One pace every 500 ms. The first call comes after 500 ms, and repeat 9 gives the other nine
        this.paceTimer = this.time.addEvent({
            delay: 500,
            repeat: 9,
            callback: this.stepAway,
            callbackScope: this
        });
    }

    stepAway ()
    {
        this.pace++;

        this.paceText.setText(this.pace);
        this.playSound((this.pace % 2) ? 'step1' : 'step2');

        if (this.pace === 10)
        {
            this.mode = 'waiting';

            //  Pick a random time to say DRAW after
            const delay = Phaser.Math.Between(this.drawDelayMin, this.drawDelayMax);

            this.drawTimer = this.time.delayedCall(delay, this.startDraw, [], this);
        }
    }

    startDraw ()
    {
        this.mode = 'draw';

        this.paceText.setText('');
        this.helpText.setText('');
        this.drawSign.setVisible(true);

        //  He shoots when this fires. Its delay is his reaction time, and its elapsed time will be yours
        const reactionTime = Phaser.Math.Between(this.reactionTimeMin, this.reactionTimeMax);

        this.cowboyTimer = this.time.delayedCall(reactionTime, this.heShoots, [], this);
    }

    fire ()
    {
        switch (this.mode)
        {
            case 'pacing':
                //  Your back is still turned, so a shot does nothing
                break;

            case 'waiting':
                this.cheat();
                break;

            case 'draw':
                this.youWin();
                break;

            case 'over':
                //  Ignore a shot that lands just after the round ends, so you get to see how it went
                if (this.time.now - this.roundOverAt > 500)
                {
                    this.startRound();
                }
                break;
        }
    }

    youWin ()
    {
        //  Read the timer before removing it: remove() sets its elapsed time to the full delay
        const yourTime = Math.round(this.cowboyTimer.getElapsed());
        const hisTime = this.cowboyTimer.delay;
        const margin = this.cowboyTimer.getRemaining();

        //  Cancel his shot. heShoots will never be called
        this.cowboyTimer.remove();

        this.playSound('pistol');

        let message = 'He draws ...\nBut you shoot first.\nYou killed him!';

        //  He was less than 100 ms from firing
        if (margin < 100)
        {
            message = 'He draws ...\nYou shoot first, just!\nYou killed him!';
        }

        this.endRound('win', message, `You ${yourTime} ms\nHim ${hisTime} ms`);
    }

    heShoots ()
    {
        this.playSound('shotgun');

        this.endRound('lose', 'He draws ...\nand shoots.\nYou are dead!', `Him ${this.cowboyTimer.delay} ms\nYou too slow`);
    }

    cheat ()
    {
        //  DRAW was still to come. How long was left on its timer?
        const early = Math.round(this.drawTimer.getRemaining());

        //  Cancel DRAW, or startDraw would run in the middle of the result
        this.drawTimer.remove();

        this.playSound('pistol');

        this.endRound('win', 'You fired before Draw.\nYou killed him!\nA cowardly victory.', `${early} ms\ntoo early`);
    }

    endRound (texture, message, times)
    {
        this.mode = 'over';
        this.roundOverAt = this.time.now;

        this.cowboy.setTexture(texture);
        this.drawSign.setVisible(false);
        this.paceText.setText('');
        this.helpText.setText(message);
        this.timeText.setText(times);
    }

    playSound (key)
    {
        //  Until a click or key press unlocks Web Audio, skip sounds rather than let them pile up
        if (!this.sound.locked)
        {
            this.sound.play(key);
        }
    }

    toggleSound ()
    {
        //  While audio is locked, this click or key press is the one that unlocks it, so leave the sound on
        if (this.sound.locked)
        {
            return;
        }

        //  Keep our own flag: sound.mute reads the gain back from Web Audio, which can lag a moment behind setMute
        this.muted = !this.muted;

        this.sound.setMute(this.muted);
        this.soundText.setText(this.muted ? 'Sound off' : 'Sound on');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#24140c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
