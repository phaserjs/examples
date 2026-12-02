import HexGrid from './HexGrid.js';
import Launcher from './Launcher.js';

//  MainGame wires together the HexGrid, Launcher, ceiling pressure meter,
//  HUD, level clears, and Game Over flow.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.grid;
        this.launcher;
        this.ceilingBar;

        this.scoreText;
        this.bestText;
        this.levelText;
        this.shotPips = [];

        this.score = 0;
        this.highScore = 0;
        this.level = 1;
        this.missesUntilDrop = 6;
        this.maxMisses = 6;
        this.isGameOver = false;
    }

    create ()
    {
        this.score = 0;
        this.highScore = this.registry.get('highscore') || 0;
        this.level = 1;
        this.isGameOver = false;
        this.shotPips = [];

        this.createChamber();

        this.grid = new HexGrid(this, {
            left: 100,
            right: 540,
            top: 58,
            dangerY: 508
        });

        this.launcher = new Launcher(this, this.grid, 320, 566);

        this.createHUD();
        this.setupControls();
        this.startLevel(1);
    }

    createChamber ()
    {
        //  Dark glowing playfield well (440px wide = 11 x 40px bubbles)
        this.add.rectangle(320, 336, 444, 558, 0x161f3d, 0.96)
            .setStrokeStyle(3, 0x4466aa)
            .setDepth(0);

        //  Solid sliding ceiling bar visually tracks ceilingOffsetY drops
        this.ceilingBar = this.add.rectangle(320, 58, 440, 12, 0x4466aa)
            .setOrigin(0.5, 1)
            .setDepth(8);

        //  Dashed danger line above the launcher
        const danger = this.add.graphics().setDepth(3);
        danger.lineStyle(2, 0xff4466, 0.55);

        for (let x = 108; x < 532; x += 16)
        {
            danger.lineBetween(x, 508, x + 8, 508);
        }
    }

    createHUD ()
    {
        this.scoreText = this.add.bitmapText(20, 18, 'arcade', 'SCORE 0', 16).setDepth(15);

        this.levelText = this.add.bitmapText(320, 18, 'arcade', 'LEVEL 1', 16)
            .setOrigin(0.5, 0)
            .setTint(0x55ddff)
            .setDepth(15);

        this.bestText = this.add.bitmapText(620, 18, 'arcade', 'BEST ' + this.highScore, 16)
            .setOrigin(1, 0)
            .setTint(0xffdd55)
            .setDepth(15);

        //  Visual countdown pips showing how many non-popping shots remain before ceiling drops
        this.add.bitmapText(458, 594, 'arcade', 'DROP', 10)
            .setOrigin(0.5)
            .setTint(0x99aacc)
            .setDepth(15);

        for (let i = 0; i < this.maxMisses; i++)
        {
            const pip = this.add.circle(418 + (i * 16), 574, 5, 0xffdd55).setDepth(15);
            this.shotPips.push(pip);
        }
    }

    setupControls ()
    {
        this.input.on('pointermove', (pointer) =>
        {
            if (!this.isGameOver)
            {
                this.launcher.aimAt(pointer.x, pointer.y);
            }
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.isGameOver)
            {
                return;
            }

            if (pointer.rightButtonDown())
            {
                this.launcher.swapColors();
                return;
            }

            this.launcher.aimAt(pointer.x, pointer.y);
            this.launcher.fire();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            if (!this.isGameOver)
            {
                this.launcher.fire();
            }
        });

        this.input.keyboard.on('keydown-S', () => this.launcher.swapColors());
    }

    startLevel (levelNum)
    {
        this.level = levelNum;
        this.maxMisses = Math.max(4, 6 - Math.floor((this.level - 1) / 2));
        this.missesUntilDrop = this.maxMisses;

        this.levelText.setText('LEVEL ' + this.level);
        this.ceilingBar.y = 58;

        this.grid.populateLevel(this.level);
        this.launcher.resetQueue();
        this.updateDropPips();
    }

    onShotLanded (result)
    {
        if (result.popped > 0)
        {
            const gained = (result.popped * 20) + (result.dropped * 40);
            this.addScore(gained);
            this.showBanner('+' + gained, result.dropped > 0 ? 0xffdd55 : 0x55ddff);
        }
        else
        {
            //  No match: tick down the ceiling drop counter
            this.missesUntilDrop--;

            if (this.missesUntilDrop <= 0)
            {
                this.missesUntilDrop = this.maxMisses;
                const crossed = this.grid.dropCeiling();

                this.tweens.add({
                    targets: this.ceilingBar,
                    y: 58 + this.grid.ceilingOffsetY,
                    duration: 180,
                    ease: 'Quad.easeOut'
                });

                if (crossed)
                {
                    this.triggerGameOver();
                    return;
                }
            }

            this.updateDropPips();
        }

        if (result.cleared)
        {
            this.launcher.isLocked = true;
            this.addScore(500);
            this.showBanner('LEVEL CLEAR! +500', 0x44ee88);

            this.time.delayedCall(1200, () => this.startLevel(this.level + 1));
            return;
        }

        if (result.crossedDanger)
        {
            this.triggerGameOver();
        }
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
            this.bestText.setText('BEST ' + this.highScore);
        }
    }

    updateDropPips ()
    {
        for (let i = 0; i < this.shotPips.length; i++)
        {
            this.shotPips[i].setVisible(i < this.maxMisses);
            this.shotPips[i].setFillStyle(i < this.missesUntilDrop ? 0xffdd55 : 0x2b3655);
        }
    }

    showBanner (label, tint)
    {
        const text = this.add.bitmapText(320, 310, 'arcade', label, 22)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(20);

        this.tweens.add({
            targets: text,
            y: 260,
            alpha: 0,
            duration: 850,
            ease: 'Quad.easeOut',
            onComplete: () => text.destroy()
        });
    }

    triggerGameOver ()
    {
        if (this.isGameOver)
        {
            return;
        }

        this.isGameOver = true;
        this.launcher.isLocked = true;

        this.add.rectangle(320, 320, 400, 220, 0x0e1428, 0.94)
            .setStrokeStyle(3, 0xff5566)
            .setDepth(24);

        this.add.bitmapText(320, 256, 'arcade', 'GAME OVER', 30)
            .setOrigin(0.5)
            .setTint(0xff5566)
            .setDepth(25);

        this.add.bitmapText(
            320,
            344,
            'arcade',
            'SCORE ' + this.score +
            '\nBEST  ' + this.highScore +
            '\n\nCLICK OR PRESS SPACE',
            15
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(25);

        const returnToMenu = () => this.scene.start('MainMenu');

        this.time.delayedCall(500, () =>
        {
            this.input.once('pointerdown', returnToMenu);
            this.input.keyboard.once('keydown-SPACE', returnToMenu);
            this.input.keyboard.once('keydown-ENTER', returnToMenu);
        });
    }

    update (time, delta)
    {
        if (!this.isGameOver)
        {
            this.launcher.update(delta, (result) => this.onShotLanded(result));
        }
    }
}
