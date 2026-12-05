declare module '@strudel/web';
declare module '@strudel/mini/krill-parser.js' {
  export function parse(input: string): unknown;
}
// Yalnızca testlerde (YZ parçasının Strudel'de değerlendirilmesi): @strudel/web'in kendi bağımlılıkları
declare module '@strudel/core';
declare module '@strudel/mini';
declare module '@strudel/tonal';
declare module '@strudel/transpiler';
