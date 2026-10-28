import { test,expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { resolve,relative,sep,dirname,isAbsolute } from 'node:path';
import plan from '../../../src/curriculum/plan.json' with { type: 'json' };

function within(root:string,path:string){
  const name=relative(root,path);return name!=='..'&&!name.startsWith('..'+sep)&&!isAbsolute(name);
}

// Whole-book campaign source. Run only after all 66 source chapters exist and
// the owner has explicit machine-use clearance. M1-only runs select its files.
for(const chapter of plan.chapters){
  test(`${chapter.id}: real lesson, five graded exercises and exact Python display`,async({page,baseURL})=>{
    if(!baseURL)throw new Error('Configure the owner-reviewed root/subpath BOOK_TEST_URL.');
    const expectedOrigin=new URL(baseURL).origin;
    const externalRequests:string[]=[],browserErrors:string[]=[],failedRequests:string[]=[],httpErrors:string[]=[];
    page.on('pageerror',error=>browserErrors.push(error.message));
    page.on('console',message=>{if(message.type()==='error')browserErrors.push(message.text());});
    page.on('requestfailed',request=>failedRequests.push(`${request.url()}: ${request.failure()?.errorText}`));
    page.on('response',response=>{if(response.status()>=400)httpErrors.push(`${response.status()} ${response.url()}`);});
    page.on('request',request=>{const url=new URL(request.url());if(['http:','https:'].includes(url.protocol)&&url.origin!==expectedOrigin)externalRequests.push(url.href);});
    const response=await page.goto(`chapters/${chapter.slug}/`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading',{level:1})).toHaveText(chapter.title);
    const lab=page.locator(`[data-lesson="${chapter.id}"]`);
    await expect(lab).toHaveCount(1);await expect(lab).toBeVisible();
    await lab.locator('xpath=ancestor::astro-island[1][not(@ssr)]').waitFor({state:'attached'});
    const questions=lab.getByRole('region',{name:'Five graded exercises',exact:true}).getByRole('group');await expect(questions).toHaveCount(5);
    for(let i=0;i<5;i++){
      const question=questions.nth(i);await question.getByRole('radio').first().check();
      const feedback=question.getByRole('status');await expect(feedback).toBeVisible();
      expect((await feedback.innerText()).trim().length).toBeGreaterThan(25);
    }
    const sourcePath=resolve(`src/parts/${chapter.part}/chapters/${chapter.slug}.mdx`);
    const mdx=await readFile(sourcePath,'utf8');
    const pythonImports=[...mdx.matchAll(/import\s+\w+\s+from\s+['"]([^'"]+\.py)\?raw['"]/g)];
    expect(pythonImports.length,'Every lesson displays its actual executable Python source').toBeGreaterThan(0);
    const pythonPaths=pythonImports.map(match=>resolve(dirname(sourcePath),match[1]));
    expect(pythonPaths.some(path=>within(resolve(`code/python/${chapter.part}`),path)),'Each chapter needs its own Part reference').toBe(true);
    for(let i=0;i<pythonImports.length;i++){
      const pythonPath=pythonPaths[i];
      // Composed lessons display actual reused helpers from earlier Book IV Parts.
      expect(within(resolve('code/python'),pythonPath),'Displayed Python must stay inside Book IV').toBe(true);
      const block=page.locator('details.python-source').nth(i);
      // Helper modules may sit in another disclosure; exact DOM source parity
      // is independent of the separately reviewed disclosure accessibility.
      if(await block.locator('summary').isVisible())await block.locator('summary').click();
      expect(await block.locator('pre code').textContent()).toBe(await readFile(pythonPath,'utf8'));
    }
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
    expect(overflow,'Wide matrices and equations need their own scroll container').toBe(false);
    const controlOverflow=await lab.locator('.lab-controls label').evaluateAll(labels=>labels.filter(label=>label.getClientRects().length>0&&label.scrollWidth>label.clientWidth+1).map(label=>label.textContent));
    expect(controlOverflow,'Control labels and selects must fit their grid cells').toEqual([]);
    await expect(page.locator('.katex-display:not([tabindex="0"])')).toHaveCount(0);
    const headingOverlap=await lab.evaluate(element=>{
      const heading=element.querySelector('.lab-heading h2')?.getBoundingClientRect(),reset=element.querySelector('.lab-heading button')?.getBoundingClientRect();
      return !!heading&&!!reset&&heading.left<reset.right&&heading.right>reset.left&&heading.top<reset.bottom&&heading.bottom>reset.top;
    });
    expect(headingOverlap,'Lesson title and reset control must remain separate').toBe(false);
    // Core pages must not fetch external models, APIs, fonts or executable code.
    // External prerequisite hyperlinks are allowed; this test does not follow them.
    expect(externalRequests).toEqual([]);
    expect(browserErrors).toEqual([]);expect(failedRequests).toEqual([]);expect(httpErrors).toEqual([]);
    expect((await new AxeBuilder({page}).analyze()).violations).toEqual([]);
    const visualChapters=['IV-05','IV-08','IV-17','IV-20','IV-25','IV-29','IV-33','IV-36','IV-39','IV-43','IV-47','IV-49','IV-53','IV-56','IV-66'];
    if(visualChapters.includes(chapter.id)){
      await lab.evaluate(element=>window.scrollTo(0,Math.max(0,window.scrollY+element.getBoundingClientRect().top-80)));
      await page.screenshot({path:test.info().outputPath(`${chapter.id}-workbench.png`)});
    }
  });
}
