import {
    inject,
    bindable
} from 'aurelia-framework';
import {
    EventAggregator
} from 'aurelia-event-aggregator';
import { TouchInputService } from 'services/touch-input-service';

@inject(EventAggregator, TouchInputService)
export class BoardCustomElement {

    constructor(eventAggregator, touchInputService) {
        this._ea = eventAggregator;
        this._ts = touchInputService;
    }

    onTouchStart(event) {
        this._ts.onTouchStart(event);
    }

    onTouchEnd(event) {
        this._ts.onTouchEnd(event);
    }

}
