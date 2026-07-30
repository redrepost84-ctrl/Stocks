const inno = require('innosetup-compiler');

inno('setup.iss', function (error) {
  if (error) {
    console.error('Failed to compile installer:', error);
  } else {
    console.log('Successfully compiled StocksGameSetup.exe!');
  }
});
