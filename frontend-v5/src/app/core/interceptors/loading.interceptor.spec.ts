import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";

import { LoadingService } from "../services/loading.service";
import { loadingInterceptor, SEM_INDICADOR } from "./loading.interceptor";

describe("loadingInterceptor", () => {
  it("acende o indicador do topo, menos no pedido que diz que não quer", () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([loadingInterceptor])), provideHttpClientTesting(),
      ],
    });
    const iniciar = vi.spyOn(TestBed.inject(LoadingService), "start");
    const finalizar = vi.spyOn(TestBed.inject(LoadingService), "finish");
    const http = TestBed.inject(HttpClient);
    const api = TestBed.inject(HttpTestingController);

    http.get("/a", { context: new HttpContext().set(SEM_INDICADOR, true) }).subscribe();
    api.expectOne("/a").flush({});
    expect([iniciar.mock.calls.length, finalizar.mock.calls.length]).toEqual([0, 0]);

    http.get("/b").subscribe();
    api.expectOne("/b").flush({});
    expect([iniciar.mock.calls.length, finalizar.mock.calls.length]).toEqual([1, 1]);
  });
});
