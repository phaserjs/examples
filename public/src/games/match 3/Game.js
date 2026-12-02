import Board from './Board.js';

//  MainGame binds together the Board module, side HUD panel (Score, Level,
//  Goal progress bar, Moves remaining), floating combo popups, and level loops.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.board;

        this.scoreText;
        this.bestText;
        this.levelText;
        this.movesText;
        this.goalText;
        this.progressBar;
        this.overlayCard;
        this.overlayTitle;
        this.overlayBody;

        this.score = 0;
        this.highScore = 0;
        this.level = 1;
        this.levelScore = 0;
        this.levelGoal = 1000;
        this.movesLeft = 20;
    }

    create ()
    {
        this.score = 0;
        this.highScore = this.registry.get('highscore') || 0;
        this.level = 1;

        //  Subtle starfield background
        for (let i = 0; i < 55; i++)
        {
            this.add.circle(
                Phaser.Math.Between(0, 800),
                Phaser.Math.Between(0, 600),
                Phaser.Math.Between(1, 2),
                0xffffff,
                Phaser.Math.FloatBetween(0.12, 0.4)
            );
        }

        //  Instantiate the 8x8 Match-3 board on the right side of the canvas
        this.board = new Board(this, {
            rows: 8,
            cols: 8,
            cellSize: 64,
            originX: 252,
            originY: 44,
            onMatchCleared: (info) => this.handleMatchCleared(info),
            onMoveCommitted: () => this.handleMoveCommitted(),
            onTurnFinished: () => this.handleTurnFinished()
        });

        this.createHUD();
        this.startLevel(1);
    }

    createHUD ()
    {
        //  Left sidebar stats panel
        this.add.rectangle(116, 300, 196, 530, 0x1e1a42, 0.92)
            .setStrokeStyle(3, 0x554ca8)
            .setDepth(2);

        this.add.bitmapText(116, 62, 'arcade', 'GEM SWAP', 18)
            .setOrigin(0.5)
            .setTint(0x66eeff)
            .setDepth(5);

        this.add.bitmapText(116, 118, 'arcade', 'LEVEL', 13).setOrigin(0.5).setTint(0xaaaadd).setDepth(5);
        this.levelText = this.add.bitmapText(116, 146, 'arcade', '1', 26)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setDepth(5);

        this.add.bitmapText(116, 206, 'arcade', 'SCORE', 13).setOrigin(0.5).setTint(0xaaaadd).setDepth(5);
        this.scoreText = this.add.bitmapText(116, 234, 'arcade', '0', 22)
            .setOrigin(0.5)
            .setTint(0xffffff)
            .setDepth(5);

        this.add.bitmapText(116, 286, 'arcade', 'GOAL', 13).setOrigin(0.5).setTint(0xaaaadd).setDepth(5);
        this.goalText = this.add.bitmapText(116, 310, 'arcade', '0 OF 1000', 11)
            .setOrigin(0.5)
            .setTint(0x66ff99)
            .setDepth(5);

        //  Level goal progress meter
        this.add.rectangle(116, 336, 156, 16, 0x0d0b1e)
            .setStrokeStyle(2, 0x554ca8)
            .setDepth(5);

        this.progressBar = this.add.rectangle(40, 336, 0, 12, 0x44ee66)
            .setOrigin(0, 0.5)
            .setDepth(6);

        this.add.bitmapText(116, 392, 'arcade', 'MOVES', 13).setOrigin(0.5).setTint(0xaaaadd).setDepth(5);
        this.movesText = this.add.bitmapText(116, 426, 'arcade', '20', 30)
            .setOrigin(0.5)
            .setTint(0xff88dd)
            .setDepth(5);

        this.add.bitmapText(116, 496, 'arcade', 'BEST', 12).setOrigin(0.5).setTint(0xaaaadd).setDepth(5);
        this.bestText = this.add.bitmapText(116, 520, 'arcade', String(this.highScore), 15)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setDepth(5);

        //  Modal card for Level Complete / Game Over
        this.overlayCard = this.add.rectangle(508, 300, 400, 230, 0x14122b, 0.92)
            .setStrokeStyle(3, 0xffdd55)
            .setDepth(24)
            .setVisible(false);

        this.overlayTitle = this.add.bitmapText(508, 236, 'arcade', '', 26)
            .setOrigin(0.5)
            .setDepth(25)
            .setVisible(false);

        this.overlayBody = this.add.bitmapText(508, 324, 'arcade', '', 14)
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(25)
            .setVisible(false);
    }

    startLevel (levelNum)
    {
        this.level = levelNum;
        this.levelScore = 0;
        this.levelGoal = 800 + ((this.level - 1) * 450);
        this.movesLeft = Math.max(14, 21 - Math.floor((this.level - 1) / 2));

        this.board.isLocked = false;
        this.hideOverlay();

        this.levelText.setText(String(this.level));
        this.movesText.setText(String(this.movesLeft)).setTint(0xff88dd);
        this.updateGoalHUD();

        this.board.populate();
    }

    handleMoveCommitted ()
    {
        this.movesLeft = Math.max(0, this.movesLeft - 1);
        this.movesText.setText(String(this.movesLeft));

        if (this.movesLeft <= 5)
        {
            this.movesText.setTint(0xff4455);
        }
    }

    handleMatchCleared (info)
    {
        this.score += info.points;
        this.levelScore += info.points;
        this.scoreText.setText(String(this.score));

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
            this.bestText.setText(String(this.highScore));
        }

        this.updateGoalHUD();

        const label = info.combo > 1 ? '+' + info.points + ' X' + info.combo : '+' + info.points;
        const tint = info.combo > 1 ? 0xffee44 : 0xffffff;

        const popup = this.add.bitmapText(info.x, info.y, 'arcade', label, info.combo > 1 ? 18 : 15)
            .setOrigin(0.5)
            .setTint(tint)
            .setDepth(18);

        this.tweens.add({
            targets: popup,
            y: info.y - 44,
            alpha: 0,
            duration: 750,
            ease: 'Quad.easeOut',
            onComplete: () => popup.destroy()
        });
    }

    handleTurnFinished ()
    {
        if (this.levelScore >= this.levelGoal)
        {
            this.board.isLocked = true;
            const moveBonus = this.movesLeft * 50;
            this.score += moveBonus;
            this.scoreText.setText(String(this.score));

            if (this.score > this.highScore)
            {
                this.highScore = this.score;
                this.registry.set('highscore', this.highScore);
                this.bestText.setText(String(this.highScore));
            }

            this.showOverlay(
                'LEVEL ' + this.level + ' CLEAR!',
                0x66ff99,
                'MOVE BONUS +' + moveBonus + '\n\nCLICK FOR LEVEL ' + (this.level + 1),
                () => this.startLevel(this.level + 1)
            );
        }
        else if (this.movesLeft <= 0)
        {
            this.board.isLocked = true;

            this.showOverlay(
                'OUT OF MOVES',
                0xff5566,
                'FINAL SCORE ' + this.score + '\nBEST SCORE ' + this.highScore + '\n\nCLICK TO RETURN',
                () => this.scene.start('MainMenu')
            );
        }
    }

    updateGoalHUD ()
    {
        this.goalText.setText(this.levelScore + ' OF ' + this.levelGoal);
        const pct = Phaser.Math.Clamp(this.levelScore / this.levelGoal, 0, 1);

        this.tweens.add({
            targets: this.progressBar,
            width: 152 * pct,
            duration: 220,
            ease: 'Quad.easeOut'
        });
    }

    showOverlay (title, tint, body, onContinue)
    {
        this.overlayCard.setVisible(true);
        this.overlayTitle.setText(title).setTint(tint).setVisible(true);
        this.overlayBody.setText(body).setVisible(true);

        this.time.delayedCall(350, () =>
        {
            this.input.once('pointerdown', onContinue);
            this.input.keyboard.once('keydown-SPACE', onContinue);
            this.input.keyboard.once('keydown-ENTER', onContinue);
        });
    }

    hideOverlay ()
    {
        this.overlayCard.setVisible(false);
        this.overlayTitle.setVisible(false);
        this.overlayBody.setVisible(false);
    }
}
