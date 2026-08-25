export function promisify(fn: any) {
  return function (...args: any[]) {
    return new Promise((resolve, reject) => {
      fn(...args, (err: any, res: any) => {
        if (err) reject(err);
        else resolve(res);
      });
    });
  };
}
export default { promisify };
