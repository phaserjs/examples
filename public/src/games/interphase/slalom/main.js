import Preloader from './Preloader.js';
import MainMenu from './MainMenu.js';
import Game from './Game.js';

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#ffffff',
    parent: 'phaser-example',
    pixelArt: true,
    loader: {
        baseURL: new URL('./', window.location.href).href
    },
    physics: {
        default: 'arcade',
        arcade: {
            debugShowVelocity: false
        }
    },
    scene: [ Preloader, MainMenu, Game ]
};

const game = new Phaser.Game(config);
