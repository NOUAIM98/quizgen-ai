# Skill: New API Route

## When to use
Adding any new endpoint to the Express server.

## Steps

1. **Create the route file** in `server/src/routes/`
```js
// server/src/routes/[name].routes.js
const express = require('express');
const router = express.Router();
const { methodName } = require('../controllers/[name].controller');

router.post('/', methodName);

module.exports = router;
```

2. **Create the controller** in `server/src/controllers/`
```js
// server/src/controllers/[name].controller.js
const [name]Service = require('../services/[name].service');

const methodName = async (req, res) => {
  try {
    const { field1, field2 } = req.body;

    // validate input
    if (!field1) {
      return res.status(400).json({ error: true, message: 'field1 is required' });
    }

    const result = await [name]Service.doSomething(field1, field2);
    return res.status(200).json({ error: false, data: result });

  } catch (err) {
    console.error('[ControllerName] error:', err.message);
    return res.status(500).json({ error: true, message: 'Something went wrong' });
  }
};

module.exports = { methodName };
```

3. **Create the service** in `server/src/services/`
```js
// server/src/services/[name].service.js
const doSomething = async (field1, field2) => {
  // business logic here
};

module.exports = { doSomething };
```

4. **Register the route in app.js**
```js
// Add AFTER all middleware, NEVER before body-parser
const [name]Routes = require('./routes/[name].routes');
app.use('/api/[name]', [name]Routes);
```

## Checklist
- [ ] Route file created
- [ ] Controller file created with try/catch
- [ ] Service file created with actual logic
- [ ] Route registered in app.js after middleware
- [ ] Input validation in controller before calling service
- [ ] Error response uses standard format `{ error: true, message: '...' }`

## Never
- Never put business logic in the route file
- Never put AI/DB calls in the controller — they go in the service
- Never register the route before body-parser middleware in app.js
- Never return raw error objects — always return the structured format
