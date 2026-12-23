import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';

import { NavigationService } from './navigation.service';

describe('NavigationService', () => {
  let service: NavigationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{provide: AuthService, useValue: jasmine.createSpyObj('AuthService', ['hasPerm'])}]
    });
    service = TestBed.inject(NavigationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
