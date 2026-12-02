/* Sample-only Assemble preview. Draft names and picks live only in the open sheet. */
(function(root){
  'use strict';
  function open(host,products){
    if(!host.isSample() || !products.length)return;
    const e=host.esc;
    const choices=products.map((product,index)=>
      '<label class="fa-choice"'+(index>=5?' hidden':'')+'><input type="checkbox" name="product" value="'+e(product.id)+'">'+
      '<span><small>'+e(product.brandName)+'</small><strong>'+e(product.name)+'</strong></span></label>').join('');
    const sheet=host.openSheet('Draft a facial',
      '<div class="fa-draft"><header><p class="mmv-kicker">Facials · Assemble</p><h2>Draft a facial</h2><p>Design preview · Your draft lasts until you close this screen.</p></header>'+
      '<div class="fa-layout"><form><label class="fa-field">Treatment name<input name="name" placeholder="e.g. Signature Hydrating Facial" autocomplete="off" required></label>'+
      '<fieldset><legend>Choose from saved skincare</legend>'+choices+'</fieldset>'+
      (products.length>5?'<button type="button" class="mmv-text" data-draft-more>See more</button>':'')+
      '<button class="mmv-primary" type="submit">Preview treatment</button></form>'+
      '<section class="fa-preview" aria-label="Treatment preview"><div class="fa-scene"></div><div class="fa-preview-copy">'+
      '<p class="mmv-kicker">Treatment preview</p><h3 tabindex="-1">Your facial</h3><p class="fa-count"></p><ul></ul></div></section></div>'+
      '<footer><button type="button" class="mmv-button" data-draft-edit hidden>Edit draft</button>'+
      '<button type="button" class="mmv-text" data-act="close">Back to collection</button></footer></div>',true);
    const draft=sheet.querySelector('.fa-draft'), form=draft.querySelector('form');
    const name=form.elements.namedItem('name'), title=draft.querySelector('h3'), edit=draft.querySelector('[data-draft-edit]');
    function update(){
      const ids=new Set(new FormData(form).getAll('product'));
      const picked=products.filter(product=>ids.has(product.id));
      title.textContent=name.value.trim()||'Your facial';
      draft.querySelector('.fa-count').textContent=picked.length===1?'1 product':picked.length+' products';
      draft.querySelector('ul').innerHTML=picked.map(product=>'<li><strong>'+e(product.name)+'</strong><small>'+e(product.brandName)+'</small></li>').join('');
    }
    form.addEventListener('input',()=>{name.setCustomValidity('');update()});
    form.querySelector('[data-draft-more]')?.addEventListener('click',event=>{
      const remaining=Array.from(form.querySelectorAll('.fa-choice[hidden]'));
      remaining.slice(0,5).forEach(label=>{label.hidden=false});
      remaining[0]?.querySelector('input').focus();
      if(remaining.length<=5)event.currentTarget.remove();
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!name.value.trim()){name.setCustomValidity('Enter a treatment name.');name.reportValidity();return;}
      update();draft.classList.add('is-reviewing');edit.hidden=false;title.focus();
    });
    edit.addEventListener('click',()=>{draft.classList.remove('is-reviewing');edit.hidden=true;name.focus()});
    update();
  }
  root.MMFacialDraft={open};
})(window);
