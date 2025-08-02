import {
    inject,
    bindable
} from 'aurelia-framework';
import {
    EventAggregator
} from 'aurelia-event-aggregator';

@inject(EventAggregator)
export class StartCustomElement {

    constructor(eventAggregator) {
        this._ea = eventAggregator;
        this._showStartButton = true;
        this._ea.subscribe('game', response => {
            switch (response.type) {
                case 'win':
                    this._showStartButton = true;
                    break;
                case 'start':
                    this._showStartButton = false;
                    break;
                default:

            }
        });
    }

    get showStartButton() {
        return this._showStartButton;
    }

    startGame() {
        this._ea.publish('game', { 'type': 'start', 'player': 'white' });
    }

    startTouchGame() {
        // prevent browser scrolling address bar in and out of view on swipe
        if (typeof document.requestFullscreen == 'function') {
            document.requestFullscreen();
        }
        this.startGame();
    }
}
