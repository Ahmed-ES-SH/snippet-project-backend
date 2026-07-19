import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';

import { FindSnippetsQueryDto } from './find-snippets-query.dto';

//////////////////////////////////////////////////////////
////////////////// FindSnippetsQueryDto Spec //////////////
//////////////////////////////////////////////////////////

describe('FindSnippetsQueryDto', () => {
  const validQuery = {
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'DESC',
  };

  //////////////////////////////////////////////////////////
  ///////////////// page validation ////////////////////////
  //////////////////////////////////////////////////////////

  describe('page validation', () => {
    it.each([
      { label: 'page=0', input: { ...validQuery, page: 0 } },
      { label: 'page=abc', input: { ...validQuery, page: 'abc' } },
      { label: 'page=1.5', input: { ...validQuery, page: 1.5 } },
      { label: 'page=-1', input: { ...validQuery, page: -1 } },
    ])('$label should fail validation', async ({ input }) => {
      const dto = plainToInstance(FindSnippetsQueryDto, input);
      const errors = await validate(dto);

      const pageErrors = errors.filter((e) => e.property === 'page');
      expect(pageErrors.length).toBeGreaterThan(0);
    });

    it('should accept valid page=1', async () => {
      const dto = plainToInstance(FindSnippetsQueryDto, {
        ...validQuery,
        page: 1,
      });
      const errors = await validate(dto);

      const pageErrors = errors.filter((e) => e.property === 'page');
      expect(pageErrors).toHaveLength(0);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////// limit validation ///////////////////////
  //////////////////////////////////////////////////////////

  describe('limit validation', () => {
    it.each([
      { label: 'limit=0', input: { ...validQuery, limit: 0 } },
      { label: 'limit=101', input: { ...validQuery, limit: 101 } },
      { label: 'limit=20.5', input: { ...validQuery, limit: 20.5 } },
      { label: 'limit=-5', input: { ...validQuery, limit: -5 } },
    ])('$label should fail validation', async ({ input }) => {
      const dto = plainToInstance(FindSnippetsQueryDto, input);
      const errors = await validate(dto);

      const limitErrors = errors.filter((e) => e.property === 'limit');
      expect(limitErrors.length).toBeGreaterThan(0);
    });

    it('should accept valid limit=100', async () => {
      const dto = plainToInstance(FindSnippetsQueryDto, {
        ...validQuery,
        limit: 100,
      });
      const errors = await validate(dto);

      const limitErrors = errors.filter((e) => e.property === 'limit');
      expect(limitErrors).toHaveLength(0);
    });
  });

  //////////////////////////////////////////////////////////
  ///////////////// defaults ///////////////////////////////
  //////////////////////////////////////////////////////////

  describe('defaults', () => {
    it('should apply default page=1 and limit=20 when omitted', async () => {
      const dto = plainToInstance(FindSnippetsQueryDto, {});
      const errors = await validate(dto);

      expect(errors).toHaveLength(0);
      expect(dto.page).toBe(1);
      expect(dto.limit).toBe(20);
    });
  });
});
