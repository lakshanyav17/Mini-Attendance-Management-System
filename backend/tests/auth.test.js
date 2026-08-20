const request = require('supertest');
const app = require('../server');

describe('Health check', () => {
  it('GET /api/health returns 200 and success:true', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Auth: POST /api/auth/login', () => {
  it('rejects a request with missing credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects invalid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'no_such_user', password: 'wrongpass' });
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe('Protected routes without a token', () => {
  it('GET /api/employees returns 401 without a bearer token', async () => {
    const res = await request(app).get('/api/employees');
    expect(res.statusCode).toBe(401);
  });

  it('GET /api/dashboard/stats returns 401 without a bearer token', async () => {
    const res = await request(app).get('/api/dashboard/stats');
    expect(res.statusCode).toBe(401);
  });
});
