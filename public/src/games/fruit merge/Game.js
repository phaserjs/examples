import { FRUITS } from './FruitCatalog.js';
import FruitContainer from './FruitContainer.js';
import MergeSystem from './MergeSystem.js';

//  MainGame binds together the Matter.js FruitContainer, MergeSystem, pointer
//  & keyboard drop controls, Next-Fruit preview, and the Fruit Evolution panel.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.container;
        this.mergeSystem;

        this.scoreText;
        this.bestText;
        this.nextPreview;
        this.cursors;
        this.dropKey;

        this.score = 0;
        this.highScore = 0;
    }

    create ()
    {
        this.score = 0;
        this.highScore = this.registry.get('highscore') || 0;

        //  Centered drop container with left stats panel and right evolution legend
        this.container = new FruitContainer(this, {
            left: 215,
            right: 585,
            top: 96,
            bottom: 604
        });

        this.mergeSystem = new MergeSystem(this, this.container, (points) => this.addScore(points));

        this.createSidePanels();
        this.setupControls();
    }

    createSidePanels ()
    {
        //  Left panel: Score, Best, and Next Fruit preview
        this.add.rectangle(104, 150, 168, 170, 0xfff7e4)
            .setStrokeStyle(3, 0xc98a4b);

        this.add.bitmapText(104, 92, 'arcade', 'SCORE', 14).setOrigin(0.5).setTint(0x7c5032);
        this.scoreText = this.add.bitmapText(104, 122, 'arcade', '0', 22).setOrigin(0.5).setTint(0xe0483e);

        this.add.bitmapText(104, 172, 'arcade', 'BEST', 13).setOrigin(0.5).setTint(0x7c5032);
        this.bestText = this.add.bitmapText(104, 198, 'arcade', String(this.highScore), 16)
            .setOrigin(0.5)
            .setTint(0xb5651d);

        //  Next Fruit box
        this.add.rectangle(104, 344, 168, 152, 0xfff7e4)
            .setStrokeStyle(3, 0xc98a4b);

        this.add.bitmapText(104, 294, 'arcade', 'NEXT', 14).setOrigin(0.5).setTint(0x7c5032);
        this.nextPreview = this.add.image(104, 356, FRUITS[this.container.nextTier].key);

        //  Right panel: Evolution chain legend (Cherry -> Watermelon)
        this.add.rectangle(696, 350, 168, 514, 0xfff7e4)
            .setStrokeStyle(3, 0xc98a4b);

        this.add.bitmapText(696, 118, 'arcade', 'EVOLUTION', 12).setOrigin(0.5).setTint(0x7c5032);

        FRUITS.forEach((fruit, idx) =>
        {
            const y = 160 + (idx * 55);
            const icon = this.add.image(664, y, fruit.key);
            const maxDim = 36;
            const scale = Math.min(1, maxDim / Math.max(icon.width, icon.height));
            icon.setScale(scale);

            this.add.bitmapText(700, y, 'arcade', '+' + fruit.points, 11)
                .setOrigin(0, 0.5)
                .setTint(0x7c5032);
        });
    }

    setupControls ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.dropKey = this.input.keyboard.addKey('SPACE');

        const onDrop = () =>
        {
            if (this.container.isGameOver)
            {
                return;
            }

            this.dropFruit();
        };

        this.dropKey.on('down', onDrop);
        this.cursors.down.on('down', onDrop);

        this.input.on('pointermove', (pointer) =>
        {
            this.container.setAimX(pointer.x);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.container.isGameOver)
            {
                return;
            }

            this.container.setAimX(pointer.x);
            this.dropFruit();
        });
    }

    dropFruit ()
    {
        this.container.dropCurrentFruit((nextTier) =>
        {
            this.nextPreview.setTexture(FRUITS[nextTier].key);
        });
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText(String(this.score));

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
            this.bestText.setText(String(this.highScore));
        }
    }

    triggerGameOver ()
    {
        this.add.rectangle(400, 320, 420, 230, 0x5c361e, 0.94)
            .setStrokeStyle(4, 0xffdd77)
            .setDepth(24);

        this.add.bitmapText(400, 254, 'arcade', 'JAR FULL!', 30)
            .setOrigin(0.5)
            .setTint(0xffdd77)
            .setDepth(25);

        this.add.bitmapText(
            400,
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
        if (this.container.isGameOver)
        {
            return;
        }

        //  Allow keyboard aiming alongside mouse control
        const moveStep = 340 * (delta / 1000);

        if (this.cursors.left.isDown)
        {
            this.container.setAimX(this.container.dropX - moveStep);
        }
        else if (this.cursors.right.isDown)
        {
            this.container.setAimX(this.container.dropX + moveStep);
        }

        this.container.updateOverflow(time, delta, () => this.triggerGameOver());
    }
}
