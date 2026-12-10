export default class Game extends Phaser.Scene
{
    constructor ()
    {
        super('Game');
    }

    init ()
    {
        this.score = 0;
        this.scrollSpeed = -200;
        this.itemInterval = { min: 150, max: 200 };

        this.flagCount = 0;
        this.flagInterval = 20;

        this.showDebug = false;
    }

    create ()
    {
        //  Every tree, mound of snow and flag on the hill comes from this one pool
        this.land = this.physics.add.group();

        this.player = this.physics.add.sprite(400, 200, 'skier', 1);
        this.player.setOrigin(0.5, 1);

        //  His hit box only covers the middle of his head
        this.player.setBodySize(24, 16, false);
        this.player.setOffset(4, 4);

        this.scoreText = this.add.bitmapText(16, 0, 'fat-and-tiny', 'SCORE: 0', 32);
        this.scoreText.setTint(0xff0000);
        this.scoreText.setDepth(1000);

        this.debugText = this.add.text(600, 16, '', { fontFamily: 'Courier', fontSize: '14px', color: '#000000' });
        this.debugText.setDepth(1000);
        this.debugText.setVisible(false);

        //  The first item is released after 200ms
        this.time.delayedCall(this.itemInterval.max, this.releaseItem, [], this);

        //  Press P to pause and resume the game
        this.pauseKey = this.input.keyboard.addKey('P');
        this.pauseKey.on('down', this.togglePause, this);

        //  Press D to toggle the debug display
        this.debugKey = this.input.keyboard.addKey('D');
        this.debugKey.on('down', this.toggleDebug, this);
    }

    togglePause ()
    {
        if (this.physics.world.isPaused)
        {
            this.physics.resume();
            this.time.paused = false;
        }
        else
        {
            this.physics.pause();
            this.time.paused = true;
        }
    }

    toggleDebug ()
    {
        this.showDebug = !this.showDebug;

        const world = this.physics.world;

        if (!world.debugGraphic)
        {
            world.createDebugGraphic();
        }

        world.drawDebug = this.showDebug;
        world.debugGraphic.setVisible(this.showDebug);

        this.debugText.setVisible(this.showDebug);
    }

    releaseItem ()
    {
        const x = Phaser.Math.RND.between(-16, 784);
        const y = 632;

        //  An item that has scrolled off the top of the hill, or null if every item is in use
        const item = this.land.getFirstDead();

        //  Are we releasing trees / snow or flags?
        if (this.flagCount === this.flagInterval)
        {
            //  Flags
            this.releaseFlags(x, y, item);

            this.flagCount = 0;

            this.increaseSpeed();

            //  We don't want any trees spawning in the middle of the flags
            //  Or flags that overlap with any trees, so allow a bit more time after flags
            this.time.delayedCall(500, this.releaseItem, [], this);
        }
        else
        {
            //  Snow / Trees
            const type = Phaser.Math.RND.pick([ 'tree', 'tree', 'snow' ]);

            if (type === 'tree')
            {
                this.releaseTree(x, y, item);
            }
            else
            {
                this.releaseSnow(x, y, item);
            }

            this.time.delayedCall(Phaser.Math.RND.between(this.itemInterval.min, this.itemInterval.max), this.releaseItem, [], this);
        }

        this.flagCount++;
    }

    increaseSpeed ()
    {
        //  Make things ever so slightly faster
        if (this.itemInterval.min > 50)
        {
            this.itemInterval.min -= 10;
            this.itemInterval.max -= 10;
        }

        if (this.scrollSpeed > -400)
        {
            this.scrollSpeed -= 5;
        }
    }

    releaseFlags (x, y, flag1)
    {
        //  Flags are 150px apart

        //  Stop the flags being too close to the edges
        x = Phaser.Math.Clamp(x, 16, 600);

        //  Drop them down a little
        y += 32;

        if (flag1)
        {
            flag1.enableBody(true, x, y, true, true);
            flag1.setTexture('flags', 0);
        }
        else
        {
            flag1 = this.land.create(x, y, 'flags', 0);
        }

        let flag2 = this.land.getFirstDead();

        if (flag2)
        {
            flag2.enableBody(true, x + 150, y, true, true);
            flag2.setTexture('flags', 1);
        }
        else
        {
            flag2 = this.land.create(x + 150, y, 'flags', 1);
        }

        flag1.setOrigin(0, 0);
        flag2.setOrigin(0, 0);

        //  The red flag's hit box stretches right across the gap to the blue flag
        flag1.setBodySize(134, 16, false).setOffset(16, 0);
        flag2.setBodySize(16, 16, false).setOffset(0, 0);

        flag1.setVelocityY(this.scrollSpeed);
        flag2.setVelocityY(this.scrollSpeed);

        flag1.setData('scored', false);
    }

    releaseTree (x, y, item)
    {
        if (item)
        {
            item.enableBody(true, x, y, true, true);
            item.setTexture('tree');
        }
        else
        {
            item = this.land.create(x, y, 'tree');
        }

        //  A tree's y coordinate is its base
        item.setOrigin(0, 1);

        //  A small hit box in the middle of the tree
        item.setBodySize(16, 8, false).setOffset(8, 12);

        item.setVelocityY(this.scrollSpeed);
    }

    releaseSnow (x, y, item)
    {
        if (item)
        {
            item.enableBody(true, x, y, true, true);
            item.setTexture('snow');
        }
        else
        {
            item = this.land.create(x, y, 'snow');
        }

        item.setOrigin(0, 0);
        item.setBodySize(16, 16, false).setOffset(0, 0);

        item.setVelocityY(this.scrollSpeed);
    }

    update ()
    {
        if (this.showDebug)
        {
            this.debugText.setText([
                'Pool size: ' + this.land.getLength(),
                'min: ' + this.itemInterval.min + ' max: ' + this.itemInterval.max,
                'scrollSpeed: ' + this.scrollSpeed
            ]);
        }

        if (this.physics.world.isPaused)
        {
            return;
        }

        for (const item of this.land.children)
        {
            if (item.active)
            {
                this.checkY(item);
            }
        }

        //  The player is depth sorted against the land as well
        this.player.setDepth(this.player.y);

        if (!this.player.active)
        {
            //  No need to poll the collision or controls if the player has crashed
            return;
        }

        const pointerX = this.input.activePointer.x;

        //  The further the pointer is from the player, the faster he skis towards it
        const d = Math.abs(pointerX - this.player.x) * 2;

        if (pointerX < this.player.x - 16)
        {
            this.player.setVelocityX(-d);
            this.player.setFrame(0);
        }
        else if (pointerX > this.player.x + 16)
        {
            this.player.setVelocityX(d);
            this.player.setFrame(2);
        }
        else
        {
            this.player.setFrame(1);
        }

        this.physics.overlap(this.player, this.land, this.collideItem, this.checkCollision, this);
    }

    checkCollision (player, item)
    {
        //  Once he has crashed, nothing else counts
        if (!player.active)
        {
            return false;
        }

        //  We only want him to collide with the trees, and the red flag of a gate he hasn't scored yet
        return (item.texture.key === 'tree' || (item.texture.key === 'flags' && item.frame.name === 0 && !item.getData('scored')));
    }

    collideItem (player, item)
    {
        if (item.texture.key === 'tree')
        {
            //  Keep the skis going with the player's original velocity
            const skis = this.land.create(player.x, player.y - 16, 'skis');

            skis.setVelocity(player.body.velocity.x * 1.5, player.body.velocity.y);

            if (player.frame.name > 0)
            {
                skis.setFlipX(true);
            }

            //  Stop further collision checks
            player.setActive(false);

            //  Swap the player for the crashed frame and let him scroll away with the hill
            player.setFrame(3);
            player.setVelocity(0, this.scrollSpeed);

            //  Start the Game Over timer
            this.time.delayedCall(3000, this.gameOver, [], this);
        }
        else
        {
            this.score += 10;
            this.scoreText.setText('SCORE: ' + this.score);

            //  Through the gate: it can't score again
            item.setData('scored', true);
        }
    }

    checkY (item)
    {
        if (item.y < -32)
        {
            //  Off the top of the screen: free it up to be released again
            item.disableBody(true, true);
        }
        else
        {
            //  The further down the hill, the nearer the front
            item.setDepth(item.y);
        }
    }

    gameOver ()
    {
        this.scene.start('MainMenu');
    }
}
